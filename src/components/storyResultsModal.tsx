import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/api/supabaseClient'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { pluralize } from '@/utils/pluralize'
import { Heart, Loader2, ChevronDown, ChevronUp, Flame } from 'lucide-react'
import type { StoryRow } from '@/types/story'

interface StoryResultsModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  story: StoryRow | null
  theme: string | null
  correctGuesses: number
  totalGuesses: number
  guessPercent: number
  reviewsCount: number
  userId: string // <-- Добавили
}

export const StoryResultsModal = ({
  open,
  onOpenChange,
  story,
  theme,
  correctGuesses,
  totalGuesses,
  guessPercent,
  userId,
}: StoryResultsModalProps) => {
  const [isReviewsOpen, setIsReviewsOpen] = useState(false)
  const [openFlagged, setOpenFlagged] = useState<Record<number, boolean>>({})

  const contestId = story?.contest_id
  const storyId = story?.id

  // ---------- 1. Рассказы конкурса ----------
  const { data: allContestStories, isLoading: isStoriesLoading } = useQuery({
    queryKey: ['contest-stories-results', contestId],
    enabled: !!contestId && open,
    staleTime: 1000 * 60 * 10,
    queryFn: async () => {
      const { data: participants } = await supabase
        .from('contest_participants')
        .select('id')
        .eq('contest_id', contestId!)

      const participantIds = (participants ?? []).map((p) => p.id)
      if (participantIds.length === 0) return []

      const { data, error } = await supabase
        .from('stories')
        .select('id, user_id, title, content_length, created_at')
        .eq('contest_id', contestId!)
        .in('user_id', participantIds)

      if (error) throw error
      return data ?? []
    },
  })

  // ---------- 2. Голоса конкурса (добавили voter_id) ----------
  const { data: allContestVotes, isLoading: isVotesLoading } = useQuery({
    queryKey: ['contest-votes-results', contestId],
    enabled: !!contestId && open,
    staleTime: 1000 * 60 * 10,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('votes')
        .select('story_id, voter_id, score, tags') // <-- Добавили voter_id
        .eq('contest_id', contestId!)
        .eq('is_submitted', true)
      if (error) throw error
      return data ?? []
    },
  })

  // ---------- Проверка: голосовал ли сам автор ----------
  const userVoted = useMemo(() => {
    if (!allContestVotes || !userId) return true // По умолчанию считаем, что голосовал
    return allContestVotes.some((v) => v.voter_id === userId)
  }, [allContestVotes, userId])

  // ---------- 3. storyVotes ----------
  const storyVotes = useMemo(
    () => (allContestVotes ?? []).filter((v) => v.story_id === storyId),
    [allContestVotes, storyId]
  )

  // ---------- 4. Рецензии ----------
  const { data: storyReviews, isLoading: isReviewsLoading } = useQuery({
    queryKey: ['story-reviews-all', storyId],
    enabled: !!storyId && open,
    staleTime: 1000 * 60 * 10,
    queryFn: async () => {
      const { data: reviews, error } = await supabase
        .from('read_stories')
        .select('user_id, review, read_at, is_flagged')
        .eq('story_id', storyId!)
        .not('review', 'is', null)
        .neq('review', '')
        .order('read_at', { ascending: false })

      if (error) throw error
      if (!reviews || reviews.length === 0) return []

      return reviews.map((r) => ({
        review: r.review,
        readAt: r.read_at,
        is_flagged: Boolean(r.is_flagged),
      }))
    },
  })

  // ---------- 5. Ранги/баллы ----------
  const { rank, totalScore, maxScore } = useMemo(() => {
    if (!allContestStories || !allContestVotes || !story || !userVoted) {
      return { rank: 0, totalScore: 0, maxScore: 0 }
    }

    const scoresByStory = new Map<string, number[]>()
    for (const v of allContestVotes) {
      const arr = scoresByStory.get(v.story_id)
      if (arr) arr.push(v.score ?? 0)
      else scoresByStory.set(v.story_id, [v.score ?? 0])
    }

    const ranked = allContestStories
      .map((s) => ({
        ...s,
        totalScore: (scoresByStory.get(s.id) ?? []).reduce((a, b) => a + b, 0),
      }))
      .sort((a, b) => {
        if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore
        const aLen = a.content_length ?? 0
        const bLen = b.content_length ?? 0
        if (aLen !== bLen) return aLen - bLen
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      })

    const idx = ranked.findIndex((s) => s.id === story.id)
    const myScores = scoresByStory.get(story.id) ?? []

    return {
      rank: idx !== -1 ? idx + 1 : 0,
      totalScore: myScores.reduce((a, b) => a + b, 0),
      maxScore: myScores.length ? Math.max(...myScores) : 0,
    }
  }, [allContestStories, allContestVotes, story, userVoted])

  // ---------- 6. Теги ----------
  const sortedTags = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const v of storyVotes) {
      for (const tag of v.tags ?? []) {
        counts[tag] = (counts[tag] ?? 0) + 1
      }
    }
    return Object.entries(counts).sort((a, b) => b[1] - a[1])
  }, [storyVotes])

  if (!story) return null

  const isLoading = isStoriesLoading || isVotesLoading
  const reviewsList = storyReviews ?? []
  const storyLength = story.content_length ?? story.content?.length ?? 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] max-w-2xl sm:max-w-4xl max-h-[90vh] overflow-y-auto p-6">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-center">Результаты</DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 gap-4">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-muted-foreground">Загрузка результатов...</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4 w-full max-w-4xl mx-auto mt-2">
            {/* Заголовок с названием и темой */}
            {/* Сообщение об исключении + альтернативный заголовок */}
            {!userVoted && (
              <>
                <div className="flex flex-col items-center gap-2 bg-muted/20 p-6 rounded-xl border-2 border-muted">
                  <div className="text-lg text-muted-foreground">
                    Ваш рассказ{' '}
                    <span className="text-2xl font-bold text-foreground">{story.title}</span>
                  </div>
                  <div className="text-lg text-muted-foreground">
                    на тему{' '}
                    <span className="font-semibold text-foreground text-xl">
                      «{theme || 'Без темы'}»
                    </span>
                  </div>
                </div>
                <div className="rounded-xl text-center p-6">
                  <p className="text-lg font-semibold text-red-700 mb-2">
                    Вы были исключены из общего рейтинга
                  </p>
                  <p className="text-sm text-red-600">
                    Причина: вы не участвовали в голосовании за работы других участников
                  </p>
                </div>
              </>
            )}

            {/* Основная статистика (только если голосовал) — ОРИГИНАЛЬНЫЙ БЛОК */}
            {userVoted && rank > 0 && (
              <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6 bg-muted/20 p-6 rounded-xl border-2 border-muted">
                <div className="shrink-0 flex items-center justify-center w-24 h-24">
                  {rank === 1 && (
                    <span className="text-[80px] leading-none drop-shadow-md">🥇</span>
                  )}
                  {rank === 2 && (
                    <span className="text-[80px] leading-none drop-shadow-md">🥈</span>
                  )}
                  {rank === 3 && (
                    <span className="text-[80px] leading-none drop-shadow-md">🥉</span>
                  )}
                  {rank > 3 && (
                    <div className="relative flex items-center justify-center">
                      <Heart className="w-24 h-24 text-yellow-400 fill-yellow-400 drop-shadow-md" />
                      <span className="absolute text-3xl font-bold text-yellow-900 pb-1">
                        {rank}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-1 flex-1 text-center sm:text-left">
                  <div className="text-lg text-muted-foreground flex flex-col sm:flex-row items-center sm:items-baseline justify-center sm:justify-start gap-2">
                    <span>Ваш рассказ</span>
                    <span className="text-2xl font-bold text-foreground">{story.title}</span>
                  </div>

                  <div className="text-lg text-muted-foreground">
                    на тему{' '}
                    <span className="font-semibold text-foreground text-xl">
                      «{theme || 'Без темы'}»
                    </span>
                  </div>

                  <div className="text-lg text-muted-foreground mt-1">
                    заработал{' '}
                    <span className="text-2xl font-bold text-foreground">{totalScore}</span>{' '}
                    {pluralize(totalScore, 'балл', 'балла', 'баллов')} и занял{' '}
                    <span className="text-2xl font-bold text-foreground">{rank}</span> место!
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Левая колонка: статистика */}
                <div className="flex flex-col gap-3 text-sm">
                  {userVoted && (
                    <>
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Длина текста:</span>
                        <span className="font-medium">
                          {storyLength} {pluralize(storyLength, 'знак', 'знака', 'знаков')}
                        </span>
                      </div>

                      {story.roast_level !== null && story.roast_level !== undefined && (
                        <div className="flex justify-between items-center">
                          <span className="text-muted-foreground">Уровень прожарки:</span>
                          <span
                            className={`font-medium flex items-center gap-1 ${
                              story.roast_level === 0
                                ? 'text-green-600'
                                : story.roast_level === 1
                                  ? 'text-yellow-600'
                                  : 'text-red-600'
                            }`}
                          >
                            <Flame
                              className={`w-4 h-4 ${
                                story.roast_level === 0
                                  ? 'fill-green-200'
                                  : story.roast_level === 1
                                    ? 'fill-yellow-200'
                                    : 'fill-red-200'
                              }`}
                            />
                          </span>
                        </div>
                      )}

                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">За текст проголосовало:</span>
                        <span className="font-medium">
                          {storyVotes.length}{' '}
                          {pluralize(storyVotes.length, 'человек', 'человека', 'человек')}
                        </span>
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Текст получил:</span>
                        <span className="font-medium">
                          {totalScore} {pluralize(totalScore, 'балл', 'балла', 'баллов')}
                        </span>
                      </div>

                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">
                          Максимальный балл от одного участника:
                        </span>
                        <span className="font-medium">{maxScore}</span>
                      </div>
                    </>
                  )}

                  {/* Всегда показываем: угадывание авторства */}
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Авторство текста угадали:</span>
                    <span className="font-medium">
                      {correctGuesses} из {totalGuesses} ({guessPercent}%)
                    </span>
                  </div>

                  {/* Всегда показываем: количество рецензий */}
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Для рассказа написали:</span>
                    <span className="font-medium">
                      {reviewsList.length}{' '}
                      {pluralize(reviewsList.length, 'рецензию', 'рецензии', 'рецензий')}
                    </span>
                  </div>
                </div>

                {/* Правая колонка: теги (только если голосовал) */}
                {/* Правая колонка: теги (только если голосовал) */}
                {userVoted && (
                  <div className="flex flex-col gap-2">
                    <span className="text-sm font-medium text-muted-foreground mb-1">
                      Оценки по тегам:
                    </span>
                    {sortedTags.length === 0 ? (
                      totalScore === 0 ? (
                        <div className="flex flex-col items-center justify-center w-full gap-2">
                          <span className="text-sm text-muted-foreground italic">Тегов нет</span>
                          <p className="text-[10px] text-muted-foreground text-center mb-2 max-w-xs leading-tight">
                            За ваш текст не отдали ни единого балла... Держите тортик в знак
                            утешения!
                          </p>

                          <img
                            src="/result-cake.png"
                            alt="Утешительный тортик"
                            className="w-full h-auto object-contain rounded-lg"
                          />
                        </div>
                      ) : (
                        <span className="text-sm text-muted-foreground italic">Тегов нет</span>
                      )
                    ) : (
                      <div className="flex flex-col gap-2 max-h-48 overflow-y-auto">
                        {sortedTags.map(([tag, count]) => (
                          <div
                            key={tag}
                            className="flex justify-between items-center bg-muted/40 px-3 py-2 rounded-lg text-sm"
                          >
                            <span>{tag}</span>
                            <span className="font-bold">{count}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Аккордеон рецензий (всегда показываем) */}
            <div className="rounded-xl border border-muted flex flex-col mt-2">
              <button
                type="button"
                onClick={() => setIsReviewsOpen(!isReviewsOpen)}
                className="flex items-center gap-2 w-full p-4 hover:bg-primary/10 transition-colors rounded-xl cursor-pointer"
              >
                {isReviewsOpen ? (
                  <ChevronUp className="w-5 h-5" />
                ) : (
                  <ChevronDown className="w-5 h-5" />
                )}
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-semibold">Рецензии</h2>
                </div>
              </button>

              {isReviewsOpen && (
                <div className="px-4 pb-4 flex flex-col gap-2 border-t border-muted/50 pt-3">
                  {isReviewsLoading ? (
                    <div className="flex items-center justify-center py-6 gap-2 text-sm text-muted-foreground">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Загрузка рецензий...
                    </div>
                  ) : reviewsList.length === 0 ? (
                    <p className="text-sm text-muted-foreground italic py-4 text-center">
                      Нет рецензий??? Мы выезжаем!
                    </p>
                  ) : (
                    reviewsList.map((r, i) => {
                      if (r.is_flagged) {
                        const isFlaggedOpen = openFlagged[i]

                        return (
                          <div key={i} className="flex flex-col gap-1.5 p-3 rounded-lg bg-muted/50">
                            <button
                              onClick={() =>
                                setOpenFlagged((prev) => ({ ...prev, [i]: !isFlaggedOpen }))
                              }
                              className="flex items-center gap-2 text-sm font-medium text-red-700 text-left cursor-pointer transition-colors"
                            >
                              {isFlaggedOpen ? (
                                <ChevronUp className="w-4 h-4 shrink-0" />
                              ) : (
                                <ChevronDown className="w-4 h-4 shrink-0" />
                              )}
                              <span>Рецензия помечена как несоответствующая выбранному уровню</span>
                            </button>

                            {isFlaggedOpen && (
                              <p className="leading-relaxed whitespace-pre-wrap text-sm pt-2">
                                {r.review}
                              </p>
                            )}
                          </div>
                        )
                      }

                      return (
                        <div key={i} className="flex flex-col gap-1.5 p-3 rounded-lg bg-muted/50">
                          <p className="leading-relaxed whitespace-pre-wrap text-sm">{r.review}</p>
                        </div>
                      )
                    })
                  )}
                </div>
              )}
            </div>

            {userVoted && (
              <div className="mt-4 pt-6 border-t text-center">
                <p className="text-2xl font-medium text-yellow-500">✨Спасибо за участие!✨</p>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
