import { useState, useRef, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, BarChart3, FileText } from 'lucide-react'
import { TabContainer } from '@/components/tabContainer'
import { supabase } from '@/api/supabaseClient'
import { StoryCard } from '@/components/storyCard'
import { pluralize } from '@/utils/pluralize'
import { Button } from '@/components/ui/button'
import { DownloadStoriesButton } from '@/modules/read/downloadStoriesButton'
import { useContestStories } from '@/utils/useContestStories'

export const ReadPage = () => {
  const navigate = useNavigate()
  const [isHidingRead, setIsHidingRead] = useState(false)
  const [isStatsOpen, setIsStatsOpen] = useState(false)
  const statsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (statsRef.current && !statsRef.current.contains(event.target as Node)) {
        setIsStatsOpen(false)
      }
    }
    if (isStatsOpen) document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isStatsOpen])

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

  const { data: session } = useQuery({
    queryKey: ['session'],
    queryFn: async () => {
      const { data } = await supabase.auth.getSession()
      return data.session
    },
  })

  const userId = session?.user?.id ?? ''

  const { sortedStories } = useContestStories(userId, activeContest?.id)

  // Запрос на прочитанные тексты + наличие рецензии от текущего пользователя
  const { data: readStories } = useQuery<{ story_id: string; review: string | null }[]>({
    queryKey: ['read_stories_list', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('read_stories')
        .select('story_id, review')
        .eq('user_id', userId)
      if (error) throw error
      return (data ?? []) as { story_id: string; review: string | null }[]
    },
  })

  // Запрос на количество рецензий для каждого текста
  const { data: reviewCounts } = useQuery<Record<string, number>>({
    queryKey: ['review_counts', activeContest?.id],
    enabled: !!activeContest?.id,
    queryFn: async () => {
      const { data: stories, error: storiesError } = await supabase
        .from('stories')
        .select('id')
        .eq('contest_id', activeContest!.id)
      if (storiesError) throw storiesError

      const storyIds = stories?.map((s) => s.id) ?? []
      if (storyIds.length === 0) return {}

      const { data: reviews, error: reviewsError } = await supabase
        .from('read_stories')
        .select('story_id')
        .in('story_id', storyIds)
        .not('review', 'is', null)
      if (reviewsError) throw reviewsError

      const counts: Record<string, number> = {}
      reviews?.forEach((r) => {
        counts[r.story_id] = (counts[r.story_id] || 0) + 1
      })
      return counts
    },
  })

  const readIds = new Set((readStories ?? []).map((r) => r.story_id))
  const reviewByUser = new Map(
    (readStories ?? []).filter((r) => r.review).map((r) => [r.story_id, true])
  )

  const visibleStories = isHidingRead
    ? sortedStories.filter((story) => !readIds.has(story.id))
    : sortedStories

  const totalChars = sortedStories.reduce((acc, s) => acc + (s.content?.length ?? 0), 0)
  const avgLength = sortedStories.length > 0 ? Math.round(totalChars / sortedStories.length) : 0

  const remainingChars = sortedStories
    .filter((s) => !readIds.has(s.id))
    .reduce((acc, s) => acc + (s.content?.length ?? 0), 0)

  return (
    <TabContainer title="Читать">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-end items-center gap-2 mb-4">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setIsHidingRead(!isHidingRead)}
            title={isHidingRead ? 'Показать все' : 'Скрыть прочитанное'}
          >
            {isHidingRead ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </Button>

          <div className="relative" ref={statsRef}>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setIsStatsOpen(!isStatsOpen)}
              title="Статистика"
            >
              <BarChart3 className="w-4 h-4" />
            </Button>

            {isStatsOpen && (
              <div className="absolute top-full mt-1 right-0 z-50 w-56 rounded-lg border border-border bg-background shadow-lg p-3">
                <div className="flex flex-col gap-1 text-sm">
                  <span className="text-muted-foreground">
                    Всего знаков: <strong className="text-foreground">{totalChars}</strong>
                  </span>
                  <span className="text-muted-foreground">
                    Средняя длина: <strong className="text-foreground">{avgLength}</strong>
                  </span>
                  <span className="text-muted-foreground">
                    Осталось прочитать:{' '}
                    <strong className="text-foreground">{remainingChars}</strong>
                  </span>
                </div>
              </div>
            )}
          </div>

          <DownloadStoriesButton stories={visibleStories} />
        </div>

        <div className="flex flex-col gap-3 ">
          {visibleStories.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              {isHidingRead ? 'Все рассказы уже прочитаны' : 'Нет рассказов для чтения'}
            </p>
          ) : (
            visibleStories.map((story) => {
              const charCount = story.content?.length ?? 0
              const hasReview = reviewByUser.has(story.id)
              const reviewCount = reviewCounts?.[story.id] ?? 0

              return (
                <StoryCard
                  key={story.id}
                  title={story.title}
                  description={story.description}
                  charCount={charCount}
                  charCountLabel={pluralize(charCount, 'знак', 'знака', 'знаков')}
                  onClick={() => navigate(`/read/${story.id}`)}
                  actions={
                    readIds.has(story.id) ? (
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="rounded-md px-2 py-0.5 text-xs font-medium text-green-700">
                          Прочитано
                        </span>

                        {reviewCount > 0 && (
                          <span
                            className={`ml-auto flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ${
                              hasReview ? ' text-green-700' : ' text-gray-600'
                            }`}
                          >
                            <FileText className="w-3 h-3" />
                            {reviewCount}
                          </span>
                        )}
                      </div>
                    ) : null
                  }
                />
              )
            })
          )}
        </div>
      </div>
    </TabContainer>
  )
}
