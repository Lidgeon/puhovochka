import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Users,
  Settings,
  FileText,
  AlertTriangle,
  Play,
  Pause,
  Check,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { TabContainer } from '@/components/tabContainer'
import { StoryCard } from '@/components/storyCard'
import { StoryCardActions } from '@/components/storyCardActions'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alertDialog'
import { VotingDynamics } from '@/components/votingDynamics' // <--- ИМПОРТ ГРАФИКА
import { supabase } from '@/api/supabaseClient'
import { CONTEST_STAGES } from '@/constants/contest'
import { type ContestPhase, type UserProfile, type RoastLevel } from '@/types'
import type { StoryRow } from '@/types/story'
import { TagManager } from '@/components/tagManager'

interface StoryWithReviews extends StoryRow {
  profiles?: {
    display_name: string | null
    nickname: string | null
    vk_guess_name: string | null
  } | null
  read_stories?: {
    user_id: string
    story_id: string
    review: string | null
    is_flagged: boolean
    is_review_checked: boolean // <-- ДОБАВИЛИ ЭТО
    profiles: {
      display_name: string | null
      nickname: string | null
    } | null
  }[]
}

export const AdminPage = () => {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [pendingPhase, setPendingPhase] = useState<ContestPhase | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [expandedStories, setExpandedStories] = useState<Record<string, boolean>>({})
  const [warningMessage, setWarningMessage] = useState<string | null>(null)

  const toggleReviews = (storyId: string) => {
    setExpandedStories((prev) => ({ ...prev, [storyId]: !prev[storyId] }))
  }

  // --- ЗАПРОСЫ ---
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
  })

  const { data: users } = useQuery<UserProfile[]>({
    queryKey: ['admin-users'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, nickname, display_name, vk_guess_name, status')
      if (error) throw error
      return data as UserProfile[]
    },
  })

  const { data: stories } = useQuery<StoryWithReviews[]>({
    queryKey: ['stories', activeContest?.id],
    enabled: !!activeContest?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('stories')
        .select(
          `
          *,
          profiles!stories_user_id_fkey(nickname, display_name, vk_guess_name),
          read_stories(
            user_id, 
            story_id, 
            review, 
            is_flagged,
            is_review_checked, 
            profiles!read_stories_user_id_fkey(display_name, nickname)
          )
        `
        )
        .eq('contest_id', activeContest!.id)
      if (error) throw error
      return (data ?? []) as unknown as StoryWithReviews[]
    },
  })

  // --- МУТАЦИИ ---
  const approveUser = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase
        .from('profiles')
        .update({ status: 'approved' })
        .eq('id', userId)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-users'] }),
  })

  const rejectUser = useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await supabase
        .from('profiles')
        .update({ status: 'rejected' })
        .eq('id', userId)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-users'] }),
  })

  const phase = activeContest?.current_phase ?? 'none'

  const updatePhase = useMutation({
    mutationFn: async (newPhase: ContestPhase) => {
      const { error } = await supabase
        .from('contests')
        .update({ current_phase: newPhase })
        .eq('is_active', true)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['active-contest'] })
      setDialogOpen(false)
      setPendingPhase(null)
    },
  })

  const updateTheme = useMutation({
    mutationFn: async (newTheme: string) => {
      const { error } = await supabase
        .from('contests')
        .update({ theme: newTheme })
        .eq('is_active', true)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['active-contest'] }),
  })

  const updateTimer = useMutation({
    mutationFn: async (dateString: string) => {
      // Если пусто - удаляем таймер
      const isoString = dateString ? new Date(dateString + ':00+03:00').toISOString() : null

      const { error } = await supabase
        .from('contests')
        .update({ timer_end: isoString })
        .eq('is_active', true)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['active-contest'] })
    },
  })

  const startNewContest = useMutation({
    mutationFn: async () => {
      const { data: oldContest } = await supabase
        .from('contests')
        .select('id')
        .eq('is_active', true)
        .single()
      await supabase.from('contests').update({ is_active: false }).eq('is_active', true)
      if (oldContest) {
        await supabase.from('contest_participants').delete().eq('contest_id', oldContest.id)
        await supabase.from('guessing_participants').delete().eq('contest_id', oldContest.id)
      }
      await supabase.from('contests').insert({ theme: '', current_phase: 'none', is_active: true })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['active-contest'] })
      queryClient.invalidateQueries({ queryKey: ['stories'] })
    },
  })

  const deleteStoryMutation = useMutation({
    mutationFn: async (storyId: string) => {
      const { error } = await supabase.from('stories').delete().eq('id', storyId)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['stories', activeContest?.id] }),
  })

  const flagReviewMutation = useMutation({
    mutationFn: async ({
      storyId,
      userId,
      currentStatus,
    }: {
      storyId: string
      userId: string
      currentStatus: boolean
    }) => {
      const { error } = await supabase
        .from('read_stories')
        .update({ is_flagged: !currentStatus })
        .eq('story_id', storyId)
        .eq('user_id', userId)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        predicate: (query) => query.queryKey[0] === 'stories',
      })
    },
  })

  const checkReviewMutation = useMutation({
    mutationFn: async ({
      storyId,
      userId,
      currentStatus,
    }: {
      storyId: string
      userId: string
      currentStatus: boolean
    }) => {
      const { error } = await supabase
        .from('read_stories')
        .update({ is_review_checked: !currentStatus })
        .eq('story_id', storyId)
        .eq('user_id', userId)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        predicate: (query) => query.queryKey[0] === 'stories',
      })
    },
  })

  const togglePause = useMutation({
    mutationFn: async (isPaused: boolean) => {
      const { error } = await supabase
        .from('contests')
        .update({ is_paused: isPaused })
        .eq('is_active', true)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['active-contest'] }),
  })

  const openConfirm = (newPhase: ContestPhase) => {
    let warning = null

    if (newPhase === 'writing' && !activeContest?.theme?.trim()) {
      warning =
        'У вас не установлена тема конкурса. Участники не смогут писать тексты на этапе "Пишем".'
    } else if (newPhase === 'reading') {
      const uncheckedStories = stories?.filter((s) => !s.is_admin_checked) || []
      if (uncheckedStories.length > 0) {
        warning = `У вас есть ${uncheckedStories.length} непроверенных рассказов.`
      }
    } else if (newPhase === 'results') {
      const uncheckedReviews =
        stories?.filter((s) => {
          // Ищем рецензии, которые написаны, но не проверены
          const hasUnchecked = (s.read_stories || []).some(
            (r) => r.review && r.review.trim() !== '' && !r.is_review_checked
          )
          return hasUnchecked
        }) || []
      if (uncheckedReviews.length > 0) {
        warning = `На ${uncheckedReviews.length} рассказов есть непроверенные рецензии. Рекомендуется проверить их перед переходом к результатам!`
      }
    }

    setWarningMessage(warning)
    setPendingPhase(newPhase)
    setDialogOpen(true)
  }

  const handleConfirm = () => {
    if (pendingPhase) updatePhase.mutate(pendingPhase)
  }

  const isThemeEditable = phase === 'theme_selection'
  const pendingUsers = users?.filter((u) => u.status === 'pending') || []
  const defaultTimerValue = activeContest?.timer_end
    ? new Date(activeContest.timer_end)
        .toLocaleString('sv-SE', { timeZone: 'Europe/Moscow' })
        .slice(0, 16)
        .replace(' ', 'T')
    : ''
  return (
    <div>
      <TabContainer title="Админ-панель">
        <div className="flex flex-col gap-10 w-full text-left max-w-4xl mx-auto">
          {/* 1. ОПОВЕЩЕНИЕ О ЗАЯВКАХ */}
          {pendingUsers.length > 0 && (
            <div className=" rounded-xl p-4">
              <div className="flex items-center gap-3 mb-3">
                <div className="bg-red-500 rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold">
                  {pendingUsers.length}
                </div>
                <h2 className="text-xl font-bold text-red-700 flex items-center gap-2">
                  <Users className="w-5 h-5" /> Новые заявки на регистрацию
                </h2>
              </div>
              <div className="flex flex-col gap-2">
                {pendingUsers.map((u) => (
                  <div
                    key={u.id}
                    className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 p-3 rounded-lg"
                  >
                    <div>
                      <p className="font-medium text-foreground">
                        {' '}
                        {u.vk_guess_name || 'А кто это?'}
                      </p>
                      <p className="text-sm text-muted-foreground">{u.nickname}</p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => approveUser.mutate(u.id)}
                        disabled={approveUser.isPending}
                      >
                        Одобрить
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => rejectUser.mutate(u.id)}
                        disabled={rejectUser.isPending}
                      >
                        Отклонить
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 2. УПРАВЛЕНИЕ КОНКУРСОМ */}
          <div>
            <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
              <Settings className="w-6 h-6" /> Управление конкурсом
            </h2>

            <div className="flex flex-col gap-6">
              <div>
                <h3 className="text-lg font-semibold mb-2">Текущий этап</h3>
                <div className="flex flex-wrap gap-2 mb-4">
                  {(Object.keys(CONTEST_STAGES) as ContestPhase[]).map((key) => (
                    <Button
                      key={key}
                      variant={phase === key ? 'default' : 'outline'}
                      onClick={() => openConfirm(key)}
                    >
                      {CONTEST_STAGES[key]}
                    </Button>
                  ))}
                </div>

                <div className="flex items-center gap-4 p-3 border rounded-lg w-fit">
                  <Button
                    variant={activeContest?.is_paused ? 'destructive' : 'secondary'}
                    onClick={() => togglePause.mutate(!activeContest?.is_paused)}
                    disabled={togglePause.isPending}
                    className="gap-2"
                  >
                    {activeContest?.is_paused ? (
                      <Play className="w-4 h-4" />
                    ) : (
                      <Pause className="w-4 h-4" />
                    )}
                    {activeContest?.is_paused ? 'Снять с паузы' : 'Поставить на паузу'}
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    {activeContest?.is_paused ? 'Конкурс заморожен' : 'Конкурс активен'}
                  </span>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-2">Тема конкурса</h3>
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    const theme = (new FormData(e.currentTarget).get('theme') as string).trim()
                    if (theme) updateTheme.mutate(theme)
                  }}
                  className="flex gap-2"
                >
                  <Input
                    key={activeContest?.id}
                    name="theme"
                    defaultValue={activeContest?.theme ?? ''}
                    placeholder="Введите тему"
                    disabled={!isThemeEditable}
                    className="max-w-md"
                  />
                  <Button type="submit" disabled={!isThemeEditable || updateTheme.isPending}>
                    {updateTheme.isPending ? 'Сохранение...' : 'Сохранить'}
                  </Button>
                </form>
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-2">Таймер до конца этапа (МСК)</h3>
                <form
                  key={activeContest?.timer_end || 'empty'} // <--- ВОТ ЭТО сбрасывает форму при обновлении данных
                  onSubmit={(e) => {
                    e.preventDefault()
                    const formData = new FormData(e.currentTarget)
                    const dateString = formData.get('timer') as string
                    updateTimer.mutate(dateString)
                  }}
                  className="flex gap-2 items-center"
                >
                  <Input
                    type="datetime-local"
                    name="timer"
                    defaultValue={defaultTimerValue} // <--- Берем значение напрямую
                    className="max-w-62.5"
                  />
                  <Button type="submit" disabled={updateTimer.isPending}>
                    {updateTimer.isPending ? 'Сохранение...' : 'Установить'}
                  </Button>
                  {activeContest?.timer_end && (
                    <Button
                      type="button"
                      variant="destructive"
                      onClick={() => updateTimer.mutate('')}
                      disabled={updateTimer.isPending}
                    >
                      Убрать
                    </Button>
                  )}
                </form>
                <p className="text-xs text-muted-foreground mt-1">
                  Время указывается строго по Москве (UTC+3). Оставьте пустым, чтобы отключить
                  таймер.
                </p>
              </div>

              <div className="pt-4 border-t mt-2">
                <h3 className="text-lg font-semibold text-red-600 mb-2 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5" /> Опасная зона
                </h3>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive">Начать новый конкурс</Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Начать новый конкурс?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Все текущие этапы сбросятся на "отдых". Участники будут удалены из текущего
                        конкурса.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Отмена</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => startNewContest.mutate()}
                        className="bg-red-500 text-white hover:bg-red-600"
                      >
                        Да, начать
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          </div>

          {/* 3. ДИНАМИКА ГОЛОСОВАНИЯ (вынесено в компонент) */}
          {activeContest?.id && <VotingDynamics activeContestId={activeContest.id} />}

          {/* 4. УПРАВЛЕНИЕ ТЕГАМИ */}
          <TagManager />

          {/* 4. РАБОТЫ УЧАСТНИКОВ */}
          <div>
            <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
              <FileText className="w-6 h-6" /> Работы участников
            </h2>
            {!stories || stories.length === 0 ? (
              <p className="text-sm text-muted-foreground">Пока нет загруженных работ</p>
            ) : (
              <div className="flex flex-col gap-4">
                {stories.map((story) => {
                  const reviews = (story.read_stories || []).filter(
                    (rev) => rev.review && rev.review.trim() !== ''
                  )
                  const isExpanded = expandedStories[story.id]

                  return (
                    <div
                      key={story.id}
                      className="border rounded-xl p-4 bg-card shadow-sm flex flex-col gap-3"
                    >
                      <StoryCard
                        title={story.title}
                        description={story.description}
                        authorDisplayName={story.profiles?.display_name}
                        authorVkName={story.profiles?.vk_guess_name}
                        charCount={story.content_length ?? 0}
                        checkStatus={story.is_admin_checked ? 'checked' : 'unchecked'}
                        onClick={() => navigate(`/admin/review/${story.id}`)}
                        actions={
                          <StoryCardActions
                            storyTitle={story.title ?? ''}
                            roastLevel={story.roast_level as RoastLevel | null}
                            onDelete={() => deleteStoryMutation.mutate(story.id)}
                          />
                        }
                      />

                      {reviews.length > 0 && (
                        <div className="mt-2 border-t pt-3">
                          <button
                            onClick={() => toggleReviews(story.id)}
                            className="cursor-pointer flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
                          >
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                            {isExpanded
                              ? 'Скрыть рецензии'
                              : `Показать рецензии (${reviews.length})`}
                          </button>

                          {isExpanded && (
                            <div className="mt-3 flex flex-col gap-2 max-h-60 overflow-y-auto pr-2">
                              {reviews.map((rev) => (
                                <div
                                  key={`${rev.story_id}-${rev.user_id}`}
                                  className={`text-sm p-3 rounded-md flex gap-3 justify-between items-start ${rev.is_flagged ? 'bg-destructive/20' : 'bg-muted/30'}`}
                                >
                                  <div className="flex-1">
                                    <span className="font-semibold text-foreground mr-2">
                                      {rev.profiles?.display_name ||
                                        rev.profiles?.nickname ||
                                        'Аноним'}
                                      :
                                    </span>
                                    <span className="text-muted-foreground whitespace-pre-wrap">
                                      {rev.review || 'Текст отсутствует'}
                                    </span>
                                  </div>
                                  <div className="flex gap-1 shrink-0">
                                    {/* Кнопка проверки рецензии */}
                                    <button
                                      title="Отметить рецензию как проверенную"
                                      onClick={() =>
                                        checkReviewMutation.mutate({
                                          storyId: rev.story_id,
                                          userId: rev.user_id,
                                          currentStatus: rev.is_review_checked,
                                        })
                                      }
                                      className={`cursor-pointer p-1.5 rounded transition-colors ${
                                        rev.is_review_checked
                                          ? 'text-green-600 hover:bg-green-50/10'
                                          : 'text-muted-foreground hover:text-green-500 hover:bg-green-50/10'
                                      }`}
                                    >
                                      <Check className="w-4 h-4" />
                                    </button>

                                    {/* Кнопка флага (оставляем как было) */}
                                    <button
                                      title="Отметить как не соответствующую"
                                      onClick={() =>
                                        flagReviewMutation.mutate({
                                          storyId: rev.story_id,
                                          userId: rev.user_id,
                                          currentStatus: rev.is_flagged,
                                        })
                                      }
                                      className={`cursor-pointer p-1.5 rounded transition-colors ${
                                        rev.is_flagged
                                          ? 'text-red-600 hover:text-muted-foreground'
                                          : 'text-muted-foreground hover:text-red-500'
                                      }`}
                                    >
                                      <AlertCircle className="w-4 h-4" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* 5. СПИСОК ВСЕХ ПОЛЬЗОВАТЕЛЕЙ */}
          <div>
            <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
              <Users className="w-6 h-6" /> Все пользователи
            </h2>
            {!users ? (
              <p className="text-sm text-muted-foreground">Загрузка...</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {users
                  .filter((u) => u.status === 'approved')
                  .map((u) => (
                    <div key={u.id} className="p-3 border rounded-lg text-sm bg-card flex flex-col">
                      <span className="font-medium">{u.vk_guess_name || 'Без имени'}</span>
                      <span className="text-muted-foreground text-xs">@{u.nickname}</span>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>

        {/* Диалог смены этапа */}
        {/* Диалог смены этапа */}
        <AlertDialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle
                className={warningMessage ? 'text-red-500 flex items-center gap-2' : ''}
              >
                {warningMessage && <AlertTriangle className="w-5 h-5" />}
                {warningMessage ? 'Внимание!' : 'Смена этапа'}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {warningMessage ? (
                  <span className="text-foreground">{warningMessage}</span>
                ) : (
                  <>
                    Вы уверены, что хотите сменить этап на{' '}
                    <span className="font-bold text-foreground">
                      {pendingPhase ? CONTEST_STAGES[pendingPhase] : ''}
                    </span>
                    ?
                  </>
                )}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Отмена</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleConfirm}
                disabled={updatePhase.isPending}
                className={warningMessage ? 'bg-red-500 hover:bg-red-600 text-white' : ''}
              >
                {updatePhase.isPending
                  ? 'Смена...'
                  : warningMessage
                    ? 'Всё равно перейти'
                    : 'Подтвердить'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </TabContainer>
    </div>
  )
}
