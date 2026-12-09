import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { type Session } from '@supabase/supabase-js'
import { useQuery, useQueryClient } from '@tanstack/react-query'

import { Button } from '@/components/ui/button'
import { Garland } from '@/components/garland'
import { supabase } from '@/api/supabaseClient'
import { type ContestPhase, type Profile } from '@/types'
import { useSettingsStore } from '@/stores/settingsStore'
import { Snowfall } from '@/components/snowfall'
import { useViewportHeight } from '@/utils/viewportHeight'

// Единый экран загрузки вместо мигания
const FullScreenLoader = () => (
  <div className="min-h-screen bg-background flex items-center justify-center">
    <p className="text-muted-foreground animate-pulse">Загрузка...</p>
  </div>
)

export const Layout = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const [session, setSession] = useState<Session | null>(null)
  // ✅ Явно знаем, что сессия ещё проверяется
  const [sessionLoading, setSessionLoading] = useState(true)
  const isGarlandEnabled = useSettingsStore((s) => s.isGarlandEnabled)

  useEffect(() => {
    let mounted = true

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return
      setSession(data.session)
      setSessionLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (mounted) {
        setSession(nextSession)
        setSessionLoading(false)
      }
    })

    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [])

  const userId = session?.user?.id

  // ✅ Профиль через useQuery — есть isLoading, никаких useEffect + setState
  const { data: profile, isLoading: isProfileLoading } = useQuery({
    queryKey: ['layout-profile', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('role, nickname, status, display_name')
        .eq('id', userId!)
        .single()
      if (error) throw error
      return data as Profile
    },
    // Пока заявка не одобрена — опрашиваем раз в 10 сек,
    // чтобы пустить пользователя сразу после аппрува без перезагрузки
    refetchInterval: (query) => {
      const p = query.state.data as Profile | undefined
      return p && p.status !== 'approved' && p.role !== 'admin' ? 10000 : false
    },
  })

  const isAdmin = profile?.role === 'admin'
  const isApproved = !!profile && (profile.status === 'approved' || isAdmin)

  const { data: activeContest } = useQuery({
    queryKey: ['active-contest'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('contests')
        .select('*')
        .eq('is_active', true)
        .single()
      if (error) throw error
      return data
    },
    refetchInterval: 10000,
  })

  // ✅ Эти запросы не нужны неодобренным — не шлём их зря
  const { data: participant } = useQuery({
    queryKey: ['contest-participant-layout', userId, activeContest?.id],
    enabled: !!userId && !!activeContest?.id && isApproved,
    queryFn: async () => {
      const { data } = await supabase
        .from('contest_participants')
        .select('*')
        .eq('id', userId!)
        .eq('contest_id', activeContest!.id)
        .maybeSingle()
      return data
    },
  })

  const { data: myGuessing } = useQuery({
    queryKey: ['my-guessing-layout', userId, activeContest?.id],
    enabled: !!userId && !!activeContest?.id && isApproved,
    queryFn: async () => {
      const { data } = await supabase
        .from('guessing_participants')
        .select('*')
        .eq('id', userId!)
        .eq('contest_id', activeContest!.id)
        .maybeSingle()
      return data
    },
  })

  const handleLogout = async () => {
    await supabase.auth.signOut()
    navigate('/login')
  }

  const phase = activeContest?.current_phase as ContestPhase | 'none'
  const isPaused = activeContest?.is_paused ?? false

  const writeDisabled = phase !== 'writing' || isPaused
  const readDisabled = phase !== 'reading'
  const voteDisabled = phase !== 'reading' || !participant || isPaused
  const resultsDisabled = phase !== 'results'
  const guessDisabled = phase !== 'reading' || !myGuessing || isPaused

  const vh = useViewportHeight()

  const prevUserIdRef = useRef<string | null | undefined>(undefined)

  useEffect(() => {
    let mounted = true

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return
      setSession(data.session)
      setSessionLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return
      setSession(nextSession)
      setSessionLoading(false)

      const nextUserId = nextSession?.user?.id ?? null
      const prevUserId = prevUserIdRef.current
      prevUserIdRef.current = nextUserId

      // Первое событие при загрузке страницы — просто запоминаем, не чистим
      if (prevUserId === undefined) return

      // ✅ Чистим кэш ТОЛЬКО при реальной смене пользователя (вход/выход/другой аккаунт)
      if (prevUserId !== nextUserId) {
        queryClient.clear()
      }
    })

    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [queryClient])

  useEffect(() => {
    const setAppHeight = () => {
      const height = window.innerHeight
      document.documentElement.style.setProperty('--app-height', `${height}px`)
    }

    setAppHeight()
    // НЕ слушаем resize — высота фиксируется один раз
  }, [])

  // ===== ГЕЙТЫ: строгий порядок, без дырок =====

  // 1. Сессия ещё проверяется — ничего не решаем
  if (sessionLoading) {
    return <FullScreenLoader />
  }

  // 2. Не залогинен — гостевой layout (логин/регистрация)
  if (!session) {
    return (
      <div className="min-h-screen bg-transparent p-4 md:p-6">
        <div className="mx-auto max-w-7xl overflow-hidden bg-card rounded-xl shadow-sm">
          <header className="flex h-20 items-center justify-center bg-card border-b">
            <h1 className="text-primary text-2xl font-bold">Пуховочка</h1>
          </header>
          <main>
            <Outlet />
          </main>
        </div>
      </div>
    )
  }

  // 3. ✅ КЛЮЧЕВОЕ: сессия есть, но профиль ещё грузится — НЕ пускаем в приложение
  if (isProfileLoading) {
    return <FullScreenLoader />
  }

  // 4. Профиль загружен и не одобрен (или строки профиля нет) — экран ожидания
  if (!isApproved) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 text-center">
        <div className="bg-card p-8 rounded-xl border shadow-sm max-w-md w-full">
          <h1 className="text-2xl font-bold mb-4">Заявка на рассмотрении</h1>
          <p className="text-muted-foreground mb-6">
            Ваш аккаунт ожидает одобрения администратором. Пожалуйста, подождите.
          </p>
          <Button onClick={handleLogout} variant="outline">
            Выйти
          </Button>
        </div>
      </div>
    )
  }

  // 5. Всё проверено и одобрено — только теперь приложение
  return (
    <>
      <div className="min-h-screen bg-background p-4 md:p-6 ">
        <div
          className="fixed top-0 left-0 right-0 pointer-events-none"
          style={{
            height: `${vh}px`,
            backgroundImage: `
      linear-gradient(var(--bg-overlay, transparent), var(--bg-overlay, transparent)),
      var(--bg-image, none)
    `,
            backgroundSize: 'var(--bg-size, cover)',
            backgroundRepeat: 'var(--bg-repeat, no-repeat)',
            backgroundPosition: 'center',
          }}
        />

        <div className="mx-auto max-w-7xl relative">
          <Snowfall />
          <Garland isEnabled={isGarlandEnabled} />

          {activeContest?.is_paused && (
            <div className="flex justify-center mb-2 relative z-10">
              <span className="text-red-600 font-bold rounded-full">КОНКУРС НА ПАУЗЕ</span>
            </div>
          )}
          <div className="overflow-hidden rounded-xl shadow-sm bg-surface">
            <header className="bg-card border-b relative">
              <nav className="flex flex-wrap items-center justify-center gap-x-2 px-2 py-3">
                <Button
                  variant="ghost"
                  size="default"
                  className={`text-base h-10 px-3 ${location.pathname === '/profile' ? 'bg-accent/50' : ''}`}
                  onClick={() => navigate('/profile')}
                >
                  Профиль
                </Button>
                <Button
                  variant="ghost"
                  className={`text-base h-10 px-3 ${location.pathname === '/rules' ? 'bg-accent/50' : ''}`}
                  size="default"
                  onClick={() => navigate('/rules')}
                >
                  Правила
                </Button>
                <span className="text-muted-foreground">|</span>
                <Button
                  variant="ghost"
                  size="default"
                  disabled={writeDisabled}
                  className={`text-base h-10 px-3 ${location.pathname === '/write' ? 'bg-accent/50' : ''}`}
                  onClick={() => navigate('/write')}
                >
                  Писать
                </Button>
                <Button
                  variant="ghost"
                  size="default"
                  disabled={readDisabled}
                  className={`text-base h-10 px-4 ${location.pathname === '/read' ? 'bg-accent/50' : ''}`}
                  onClick={() => navigate('/read')}
                >
                  Читать
                </Button>
                <Button
                  variant="ghost"
                  size="default"
                  disabled={voteDisabled}
                  className={`text-base h-10 px-3 ${location.pathname === '/vote' ? 'bg-accent/50' : ''}`}
                  onClick={() => navigate('/vote')}
                >
                  Голосовать
                </Button>
                <Button
                  variant="ghost"
                  size="default"
                  disabled={guessDisabled}
                  className={`text-base h-10 px-3 ${location.pathname === '/guess' ? 'bg-accent/50' : ''}`}
                  onClick={() => navigate('/guess')}
                >
                  Угадывать
                </Button>
                <span className="text-muted-foreground">|</span>
                <Button
                  variant="ghost"
                  size="default"
                  disabled={resultsDisabled}
                  className={`text-base h-10 px-3 ${location.pathname === '/results' ? 'bg-accent/50' : ''}`}
                  onClick={() => navigate('/results')}
                >
                  Результаты
                </Button>
                <span className="text-muted-foreground">|</span>
                <Button
                  variant="ghost"
                  size="default"
                  className={`text-base h-10 px-3 ${location.pathname === '/settings' ? 'bg-accent/50' : ''}`}
                  onClick={() => navigate('/settings')}
                >
                  Настройки
                </Button>
                {isAdmin && (
                  <Button
                    variant="ghost"
                    size="default"
                    className={`text-base h-10 px-3 ${location.pathname.startsWith('/admin') ? 'bg-accent/50' : ''}`}
                    onClick={() => navigate('/admin')}
                  >
                    Админпанель
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="default"
                  className="text-base h-10 px-4"
                  onClick={handleLogout}
                >
                  Выход
                </Button>
              </nav>
            </header>
            <main className="p-4 md:p-6">
              <Outlet />
            </main>
          </div>
        </div>
      </div>
    </>
  )
}
