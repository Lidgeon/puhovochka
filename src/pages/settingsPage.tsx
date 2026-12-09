import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { TabContainer } from '@/components/tabContainer'
import { Input } from '@/components/ui/input'
import { supabase } from '@/api/supabaseClient'
import { Button } from '@/components/ui/button'
import {
  READER_FONT_SIZES,
  getReaderFontSize,
  setReaderFontSize,
  type ReaderFontSize,
} from '@/utils/readerFontSize'
import type { AuthorDisplay, Theme } from '@/types/settings'
import { Undo2, Type, Palette, User, Circle, Square } from 'lucide-react'
import { useCornersTheme } from '@/utils/useCornersTheme'
import { useSettingsStore } from '@/stores/settingsStore'

export const SettingsPage = () => {
  const queryClient = useQueryClient()
  const { isSharp, setIsSharp } = useCornersTheme()

  const { data: session } = useQuery({
    queryKey: ['session'],
    queryFn: async () => {
      const { data } = await supabase.auth.getSession()
      return data.session
    },
  })

  const userId = session?.user?.id ?? ''
  const {
    isGarlandEnabled,
    setIsGarlandEnabled,
    snowIntensity,
    setSnowIntensity,
    garlandTheme, // <-- Новое
    setGarlandTheme, // <-- Новое
  } = useSettingsStore()

  const { data: profile } = useQuery<{
    author_display?: AuthorDisplay
    display_name?: string
  }>({
    queryKey: ['settings_profile', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('author_display, display_name')
        .eq('id', userId)
        .single()
      if (error) throw error
      return data as { author_display?: AuthorDisplay; display_name?: string }
    },
  })

  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem('theme') as Theme
    if (
      saved === 'dark' ||
      saved === 'light' ||
      saved === 'ficbook' ||
      saved === 'dark-purple' ||
      saved === 'ucoz' ||
      saved === 'bee'
    ) {
      return saved
    }
    return 'light'
  })

  const [displayName, setDisplayName] = useState<string | null>(null)
  const [displayNameSaved, setDisplayNameSaved] = useState(false)

  // Исправленная синхронизация имени при загрузке профиля

  const updateDisplayName = useMutation({
    mutationFn: async (value: string) => {
      const { error } = await supabase
        .from('profiles')
        .update({ display_name: value })
        .eq('id', userId)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings_profile', userId] })
      setDisplayNameSaved(true)
      setTimeout(() => setDisplayNameSaved(false), 2000)
    },
  })

  const currentDisplayName = displayName ?? profile?.display_name ?? ''

  const handleThemeChange = (newTheme: string) => {
    setTheme(newTheme as Theme)
    localStorage.setItem('theme', newTheme)
    document.documentElement.setAttribute('data-theme', newTheme)
  }

  const FONT_STEPS = [80, 90, 100, 110, 120, 130, 140] as const
  type FontScale = (typeof FONT_STEPS)[number]

  const [fontScale, setFontScale] = useState<FontScale>(() => {
    const saved = Number(localStorage.getItem('fontScale'))
    return FONT_STEPS.includes(saved as FontScale) ? (saved as FontScale) : 100
  })

  const applyFontScale = (value: number) => {
    document.documentElement.style.fontSize = `${(16 * value) / 100}px`
  }

  const handleFontScaleChange = (direction: 'up' | 'down' | 'reset') => {
    let next: FontScale = 100
    if (direction === 'up') {
      const idx = FONT_STEPS.indexOf(fontScale)
      next = FONT_STEPS[Math.min(idx + 1, FONT_STEPS.length - 1)]
    } else if (direction === 'down') {
      const idx = FONT_STEPS.indexOf(fontScale)
      next = FONT_STEPS[Math.max(idx - 1, 0)]
    }

    setFontScale(next)
    localStorage.setItem('fontScale', String(next))
    applyFontScale(next)
  }

  const [readerFontSize, setReaderFontSizeState] = useState<ReaderFontSize>(() =>
    getReaderFontSize()
  )

  const handleReaderFontSizeChange = (direction: 'up' | 'down' | 'reset') => {
    let next: ReaderFontSize = 18
    if (direction === 'up') {
      const idx = READER_FONT_SIZES.indexOf(readerFontSize)
      next = READER_FONT_SIZES[Math.min(idx + 1, READER_FONT_SIZES.length - 1)]
    } else if (direction === 'down') {
      const idx = READER_FONT_SIZES.indexOf(readerFontSize)
      next = READER_FONT_SIZES[Math.max(idx - 1, 0)]
    }

    setReaderFontSizeState(next)
    setReaderFontSize(next)
  }

  return (
    <TabContainer title="Настройки">
      {/* Убрали mx-auto, чтобы всё было по левому краю, как в админке */}
      <div className="flex flex-col gap-10 w-full max-w-4xl text-left mx-auto">
        {/* 1. ПРОФИЛЬ И АНОНИМНОСТЬ */}
        <div>
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
            <User className="w-6 h-6" /> Профиль
          </h2>
          <div className="flex flex-col gap-6">
            <div>
              <h3 className="text-lg font-semibold mb-2">Отображаемое имя</h3>
              <p className="text-sm text-muted-foreground mb-3">
                Это имя будет видно другим участникам, если вы выберете "Имя на сайте" в настройках
                анонимности.
              </p>
              <div className="flex gap-2 items-center">
                <Input
                  value={currentDisplayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Введите отображаемое имя"
                  maxLength={50}
                  className="max-w-md"
                />
                <Button
                  onClick={() => {
                    updateDisplayName.mutate(currentDisplayName)
                    setDisplayName(null) // Сбрасываем локальный стейт, чтобы он взял свежее значение из базы
                  }}
                  disabled={
                    updateDisplayName.isPending || currentDisplayName === profile?.display_name
                  }
                >
                  {updateDisplayName.isPending ? 'Сохранение...' : 'Сохранить'}
                </Button>
                {displayNameSaved && <span className="text-sm text-green-600">✓ Сохранено</span>}
              </div>
            </div>
          </div>
        </div>

        {/* 2. ВНЕШНИЙ ВИД И ОФОРМЛЕНИЕ */}
        <div>
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
            <Palette className="w-6 h-6" /> Внешний вид
          </h2>
          <div className="flex flex-col gap-6">
            <div>
              <h3 className="text-lg font-semibold mb-2 ">Тема оформления</h3>
              <div className="flex flex-wrap gap-4 justify-center">
                {/* 1. СВЕТЛАЯ ТЕМА */}
                <button
                  type="button"
                  onClick={() => handleThemeChange('light')}
                  className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 w-28 transition-all cursor-pointer bg-card ${
                    theme === 'light'
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-primary/50 hover:bg-primary/10'
                  }`}
                >
                  <div
                    data-theme="light"
                    className="w-full aspect-square rounded-md border border-border overflow-hidden flex flex-col bg-background"
                  >
                    <div className="h-3 w-full bg-card border-b border-border" />
                    <div className="flex-1 flex flex-col justify-center items-center gap-1.5 p-2">
                      <div className="w-12 h-1.5 rounded-sm bg-muted-foreground/30" />
                      <div className="w-8 h-3 rounded bg-primary mt-1" />
                    </div>
                  </div>
                  <span className="text-sm font-medium">Светлая</span>
                </button>

                {/* 2. ТЕМНАЯ ТЕМА */}
                <button
                  type="button"
                  onClick={() => handleThemeChange('dark')}
                  className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 w-28 transition-all cursor-pointer bg-card ${
                    theme === 'dark'
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-primary/50 hover:bg-primary/10'
                  }`}
                >
                  <div
                    data-theme="dark"
                    className="w-full aspect-square rounded-md border border-border overflow-hidden flex flex-col bg-background"
                  >
                    <div className="h-3 w-full bg-card border-b border-border" />
                    <div className="flex-1 flex flex-col justify-center items-center gap-1.5 p-2">
                      <div className="w-12 h-1.5 rounded-sm bg-muted-foreground/30" />
                      <div className="w-8 h-3 rounded bg-primary mt-1" />
                    </div>
                  </div>
                  <span className="text-sm font-medium">Тёмная</span>
                </button>

                {/* 3. ФИКБУК */}
                <button
                  type="button"
                  onClick={() => handleThemeChange('ficbook')}
                  className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 w-28 transition-all cursor-pointer bg-card ${
                    theme === 'ficbook' ? 'border-primary bg-primary/5' : '10'
                  }`}
                >
                  <div
                    data-theme="ficbook"
                    className="w-full aspect-square rounded-md border border-border overflow-hidden flex flex-col bg-background"
                  >
                    <div className="h-3 w-full bg-card border-b border-border" />
                    <div className="flex-1 flex flex-col justify-center items-center gap-1.5 p-2">
                      <div className="w-12 h-1.5 rounded-sm bg-muted-foreground/30" />
                      <div className="w-8 h-3 rounded bg-primary mt-1" />
                    </div>
                  </div>
                  <span className="text-sm font-medium">Фикбук</span>
                </button>
                {/* 4. ТЕМНЫЕ ПУШОЧКИ */}
                <button
                  type="button"
                  onClick={() => handleThemeChange('dark-purple')}
                  className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 w-28 transition-all cursor-pointer bg-card ${
                    theme === 'dark-purple'
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-primary/50 hover:bg-primary/10'
                  }`}
                >
                  <div
                    data-theme="dark-purple"
                    className="w-full aspect-square rounded-md border border-border overflow-hidden flex flex-col bg-background"
                  >
                    <div className="h-3 w-full bg-card border-b border-border" />
                    <div className="flex-1 flex flex-col justify-center items-center gap-1.5 p-2">
                      <div className="w-12 h-1.5 rounded-sm bg-muted-foreground/30" />
                      <div className="w-8 h-3 rounded bg-primary mt-1" />
                    </div>
                  </div>
                  <span className="text-sm font-medium">Тёмные пушочки</span>
                </button>
                {/* 5. UCOZ 2010 */}
                <button
                  type="button"
                  onClick={() => handleThemeChange('ucoz')}
                  className={`flex flex-col items-center gap-2 p-3 rounded-none border-2 w-28 transition-all cursor-pointer bg-card ${
                    theme === 'ucoz'
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-primary/50 hover:bg-muted'
                  }`}
                >
                  <div
                    data-theme="ucoz"
                    className="w-full aspect-square rounded-none border border-border overflow-hidden flex flex-col bg-background"
                  >
                    <div className="h-3 w-full bg-card border-b border-border" />
                    <div className="flex-1 flex flex-col justify-center items-center gap-1.5 p-2">
                      <div className="w-12 h-1.5 rounded-none bg-muted-foreground/30" />
                      <div className="w-8 h-3 rounded-none bg-primary mt-1" />
                    </div>
                  </div>
                  <span className="text-sm font-medium">2010</span>
                </button>
                {/* 6. ПЧЕЛА */}
                <button
                  type="button"
                  onClick={() => handleThemeChange('bee')}
                  className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 w-28 transition-all cursor-pointer bg-card ${
                    theme === 'bee'
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-primary/50 hover:bg-muted'
                  }`}
                >
                  <div
                    data-theme="bee"
                    className="w-full aspect-square rounded-md border border-border overflow-hidden flex flex-col bg-background"
                  >
                    <div className="h-3 w-full bg-card border-b border-border" />
                    <div className="flex-1 flex flex-col justify-center items-center gap-1.5 p-2">
                      <div className="w-12 h-1.5 rounded-sm bg-muted-foreground/30" />
                      <div className="w-8 h-3 rounded bg-primary mt-1" />
                    </div>
                  </div>
                  <span className="text-sm font-medium">Пчела</span>
                </button>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-2">Форма углов</h3>
              <div className="flex gap-3">
                <Button
                  variant={!isSharp ? 'default' : 'outline'}
                  onClick={() => setIsSharp(false)}
                  className="w-8 gap-2"
                >
                  <Circle className="w-4 h-4" />
                </Button>
                <Button
                  variant={isSharp ? 'default' : 'outline'}
                  onClick={() => setIsSharp(true)}
                  className="w-8 gap-2"
                >
                  <Square className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-2">Гирлянда</h3>
              <div className="flex items-center gap-3 mb-4">
                <button
                  type="button"
                  onClick={() => setIsGarlandEnabled(!isGarlandEnabled)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    isGarlandEnabled ? 'bg-primary' : 'bg-muted'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                      isGarlandEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
                <span className="text-sm font-medium">
                  {isGarlandEnabled ? 'Включена' : 'Выключена'}
                </span>
              </div>

              {/* Выбор цвета гирлянды (показываем только если она включена) */}
              {isGarlandEnabled && (
                <div className="flex items-center gap-2 mb-6">
                  <span className="text-sm font-medium mr-2">Цвет:</span>

                  {/* Золотая */}
                  <button
                    type="button"
                    onClick={() => setGarlandTheme('gold')}
                    className={`w-8 h-8 rounded-full cursor-pointer bg-linear-to-br from-[#fff8e7] to-[#ffd700] transition-all ${
                      garlandTheme === 'gold'
                        ? 'border-primary scale-110'
                        : 'border-transparent hover:scale-105'
                    }`}
                    title="Классическое золото"
                  />

                  {/* Красно-зеленая */}
                  <button
                    type="button"
                    onClick={() => setGarlandTheme('red')}
                    className={`w-8 h-8 rounded-full cursor-pointer bg-linear-to-br from-red-500 via-yellow-500 to-green-500 transition-all ${
                      garlandTheme === 'red'
                        ? 'border-primary scale-110'
                        : 'border-transparent hover:scale-105'
                    }`}
                    title="Новогодняя"
                  />

                  {/* Ледяная */}
                  <button
                    type="button"
                    onClick={() => setGarlandTheme('ice')}
                    className={`w-8 h-8 rounded-full cursor-pointer bg-linear-to-br from-[#ffffff] to-[#00e5ff] transition-all ${
                      garlandTheme === 'ice'
                        ? 'border-primary scale-110'
                        : 'border-transparent hover:scale-105'
                    }`}
                    title="Ледяная"
                  />

                  {/* Неоновая */}
                  <button
                    type="button"
                    onClick={() => setGarlandTheme('purple')}
                    className={`w-8 h-8 rounded-full cursor-pointer bg-linear-to-br from-[#f50057] to-[#d500f9] transition-all ${
                      garlandTheme === 'purple'
                        ? 'border-primary scale-110'
                        : 'border-transparent hover:scale-105'
                    }`}
                    title="Неоновая"
                  />

                  {/* Радужная */}
                  <button
                    type="button"
                    onClick={() => setGarlandTheme('rainbow')}
                    className={`w-8 h-8 rounded-full cursor-pointer bg-linear-to-br from-red-500 via-green-500 to-purple-500 transition-all ${
                      garlandTheme === 'rainbow'
                        ? 'border-primary scale-110'
                        : 'border-transparent hover:scale-105'
                    }`}
                    title="Радужная"
                  />
                </div>
              )}

              <h3 className="text-lg font-semibold mb-2">Снег</h3>
              <p className="text-sm text-muted-foreground mb-2">
                Интенсивность снегопада (0 — выключен, 5 — метель).
              </p>
              <div className="flex items-center gap-4">
                <span className="text-sm font-medium">0</span>
                <input
                  type="range"
                  min="0"
                  max="5"
                  step="1"
                  value={snowIntensity}
                  onChange={(e) => setSnowIntensity(Number(e.target.value))}
                  className="w-full max-w-xs h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
                />
                <span className="text-sm font-medium">5</span>
                <span className="ml-2 text-sm font-bold w-8 text-center bg-muted px-2 py-1 rounded">
                  {snowIntensity}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 3. ШРИФТЫ И ЧТЕНИЕ */}
        <div>
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
            <Type className="w-6 h-6" /> Шрифты
          </h2>
          <div className="flex flex-col gap-6">
            <div>
              <h3 className="text-lg font-semibold mb-2">Размер шрифта на всем сайте</h3>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="icon"
                  onClick={() => handleFontScaleChange('down')}
                  disabled={fontScale === FONT_STEPS[0]}
                  title="Уменьшить"
                >
                  <span className="text-sm font-bold leading-none">A−</span>
                </Button>
                <span className="text-sm font-medium tabular-nums min-w-12 text-center">
                  {fontScale}%
                </span>
                <Button
                  variant="secondary"
                  size="icon"
                  onClick={() => handleFontScaleChange('up')}
                  disabled={fontScale === FONT_STEPS[FONT_STEPS.length - 1]}
                  title="Увеличить"
                >
                  <span className="text-sm font-bold leading-none">A+</span>
                </Button>
                {fontScale !== 100 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleFontScaleChange('reset')}
                    className="h-8 w-8 ml-2"
                    title="Вернуть размер по умолчанию"
                  >
                    <Undo2 className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold mb-2">Размер шрифта при чтении</h3>
              <p className="text-sm text-muted-foreground mb-2">
                Влияет только на текст рассказов и модалки редактирования/рецензии
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="icon"
                  onClick={() => handleReaderFontSizeChange('down')}
                  disabled={readerFontSize === READER_FONT_SIZES[0]}
                  title="Уменьшить"
                >
                  <span className="text-sm font-bold leading-none">A−</span>
                </Button>
                <span className="text-sm font-medium tabular-nums min-w-12 text-center">
                  {readerFontSize}px
                </span>
                <Button
                  variant="secondary"
                  size="icon"
                  onClick={() => handleReaderFontSizeChange('up')}
                  disabled={readerFontSize === READER_FONT_SIZES[READER_FONT_SIZES.length - 1]}
                  title="Увеличить"
                >
                  <span className="text-sm font-bold leading-none">A+</span>
                </Button>
                {readerFontSize !== 18 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleReaderFontSizeChange('reset')}
                    className="h-8 w-8 ml-2"
                    title="Вернуть размер по умолчанию"
                  >
                    <Undo2 className="w-4 h-4" />
                  </Button>
                )}
              </div>

              <div
                className="rounded-xl border p-4 bg-paper mt-4"
                style={{ fontSize: `${readerFontSize}px` }}
              >
                <p className="text-sm text-muted-foreground mb-2">Пример текста</p>
                <p className="leading-relaxed">
                  Однажды, в суровую зимнюю метель, один маленький белый пушочек решил выйти из
                  дома, чтобы купить себе тортик. Негоже было проводить метель без тортика! Особенно
                  такую зимнюю. Собирался пушочек очень долго и очень ответственно: проверил свою
                  пуховость — тепленько ли ему, уютненько ли ему. Проверил свою сытость: не съест ли
                  он тортик на ходу, не позарится ли на лишнее. Проверил и наличие самого важного! И
                  хвост, и ушки, и крылышки - все оказалось на месте. Пушочек был полностью готов к
                  приключениям! Полностью уверенный в себе, белый пушочек за дверь. И больше его
                  никто не видел.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </TabContainer>
  )
}
