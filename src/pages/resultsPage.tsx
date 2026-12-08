import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Table } from 'lucide-react'
import { TabContainer } from '@/components/tabContainer'
import { Button } from '@/components/ui/button'
import { ResultsTableModal } from '@/components/resultsTableModal'
import { supabase } from '@/api/supabaseClient'
import { StoryCardTitle } from '@/components/storyCard/storyCardTitle'
import { StoryCardMeta } from '@/components/storyCard/storyCardMeta'
import { getAuthorDisplayName } from '@/utils/getAuthorDisplayName'
import { type Vote } from '@/types'
import type { StoryWithAuthor, RankedStory } from '@/types/results'
import { pluralize } from '@/utils/pluralize'
import { MyResults, type StoryWithStats, type StoryResultModalData } from '@/components/myResults'
import { StoryResultsModal } from '@/components/storyResultsModal'
import { computeStoriesWithStats } from '@/utils/statsCalculator'
import type { StoryListItem } from '@/types/story'

export const ResultsPage = () => {
  const navigate = useNavigate()
  const [isTableOpen, setIsTableOpen] = useState(false)
  const [showMyResults, setShowMyResults] = useState(false)
  const [resultsModalOpen, setResultsModalOpen] = useState(false)

  // 👇 Строгая типизация вместо any
  const [selectedStoryData, setSelectedStoryData] = useState<StoryResultModalData | null>(null)

  const { data: session } = useQuery({
    queryKey: ['session'],
    staleTime: 1000 * 60 * 5,
    queryFn: async () => (await supabase.auth.getSession()).data.session,
  })
  const userId = session?.user?.id ?? ''

  const { data: activeContest, isLoading: contestLoading } = useQuery({
    queryKey: ['active-contest'],
    staleTime: 1000 * 60 * 5,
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

  const { data: participants } = useQuery({
    queryKey: ['results-participants', activeContest?.id],
    enabled: !!activeContest?.id,
    staleTime: 1000 * 60 * 5,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('contest_participants')
        .select('id')
        .eq('contest_id', activeContest!.id)
      if (error) throw error
      return (data ?? []).map((p) => p.id)
    },
  })

  const { data: rawStories, isLoading: storiesLoading } = useQuery<StoryWithAuthor[]>({
    queryKey: ['results-stories', activeContest?.id],
    enabled: !!activeContest?.id,
    staleTime: 1000 * 60 * 5,
    // 👇 Явно указываем тип возвращаемого промиса
    queryFn: async (): Promise<StoryWithAuthor[]> => {
      const { data, error } = await supabase
        .from('stories')
        .select(
          'id, title, description, user_id, contest_id, created_at, roast_level, content_length, theme, is_admin_checked, profiles!stories_user_id_fkey(display_name, vk_guess_name, author_display)'
        )
        .eq('contest_id', activeContest!.id)
      if (error) throw error

      // 👇 Разворачиваем массив профилей в объект (Supabase всегда возвращает массив)
      return (data ?? []).map((s) => ({
        ...s,
        profiles: Array.isArray(s.profiles) ? s.profiles[0] : s.profiles,
      }))
    },
  })

  const { data: votes, isLoading: votesLoading } = useQuery<Vote[]>({
    queryKey: ['results-votes', activeContest?.id],
    enabled: !!activeContest?.id,
    staleTime: 1000 * 60 * 5,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('votes')
        .select('story_id, score, tags, is_submitted')
        .eq('contest_id', activeContest!.id)
        .eq('is_submitted', true)
      if (error) throw error
      return (data ?? []) as Vote[]
    },
  })

  const { data: guesses, isLoading: guessesLoading } = useQuery<
    { story_id: string; target_profile_id: string; guesser_id: string }[]
  >({
    queryKey: ['results-guesses', activeContest?.id],
    enabled: !!activeContest?.id,
    staleTime: 1000 * 60 * 5,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('guesses')
        .select('story_id, target_profile_id, guesser_id, stories!inner(contest_id)')
        .eq('stories.contest_id', activeContest!.id)
      if (error) throw error
      return (data ?? []) as { story_id: string; target_profile_id: string; guesser_id: string }[]
    },
  })

  const { data: guessingParticipants } = useQuery<{ id: string; contest_id: string }[]>({
    queryKey: ['results-guessing-participants', activeContest?.id],
    enabled: !!activeContest?.id,
    staleTime: 1000 * 60 * 5,
    queryFn: async () => {
      const { data } = await supabase
        .from('guessing_participants')
        .select('id, contest_id')
        .eq('contest_id', activeContest!.id)
      return data ?? []
    },
  })

  const { data: myReviewsStats, isLoading: myReviewsLoading } = useQuery<{
    count: number
    chars: number
  }>({
    queryKey: ['my_reviews_stats', userId, activeContest?.id],
    enabled: !!userId && !!activeContest?.id,
    staleTime: 1000 * 60 * 5,
    queryFn: async () => {
      const { data: contestStories } = await supabase
        .from('stories')
        .select('id')
        .eq('contest_id', activeContest!.id)
      const ids = (contestStories ?? []).map((s) => s.id)
      if (ids.length === 0) return { count: 0, chars: 0 }
      const { data } = await supabase
        .from('read_stories')
        .select('review')
        .eq('user_id', userId)
        .in('story_id', ids)
        .not('review', 'is', null)
        .neq('review', '')
      const reviews = data ?? []
      return {
        count: reviews.length,
        chars: reviews.reduce((sum, r) => sum + (r.review?.length ?? 0), 0),
      }
    },
  })

  const rankedStories: RankedStory[] = useMemo(() => {
    if (!rawStories || !participants || !votes || !guesses) return []
    const validStories = rawStories.filter((s) => participants.includes(s.user_id))
    const storyAuthorMap: Record<string, string> = {}
    validStories.forEach((s) => {
      storyAuthorMap[s.id] = s.user_id
    })

    const correctGuessesByStory: Record<string, number> = {}
    guesses.forEach((g) => {
      if (g.target_profile_id === storyAuthorMap[g.story_id]) {
        correctGuessesByStory[g.story_id] = (correctGuessesByStory[g.story_id] || 0) + 1
      }
    })

    const votesByStory = new Map<string, Vote[]>()
    for (const v of votes) {
      if (!v.is_submitted) continue
      const arr = votesByStory.get(v.story_id)
      if (arr) arr.push(v)
      else votesByStory.set(v.story_id, [v])
    }

    return validStories
      .map((story) => {
        const storyVotes = votesByStory.get(story.id) ?? []
        const totalScore = storyVotes.reduce((sum, v) => sum + (v.score || 0), 0)
        const correctGuesses = correctGuessesByStory[story.id] ?? 0

        const tagCounts: Record<string, number> = {}
        storyVotes.forEach((v) => {
          if (Array.isArray(v.tags))
            v.tags.forEach((tag) => {
              tagCounts[tag] = (tagCounts[tag] || 0) + 1
            })
        })
        const topTags = Object.entries(tagCounts)
          .sort(([, a], [, b]) => b - a)
          .slice(0, 3)
          .map(([tag]) => tag)

        return { ...story, totalScore, topTags, correctGuesses, guessPercentage: 0 }
      })
      .sort((a, b) => {
        if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore
        if ((a.content_length ?? 0) !== (b.content_length ?? 0))
          return (a.content_length ?? 0) - (b.content_length ?? 0)
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      })
  }, [rawStories, participants, votes, guesses])

  const myStoriesWithStats: StoryWithStats[] = useMemo(() => {
    if (!rawStories || !guesses || !userId || !activeContest || !guessingParticipants) return []

    const myStories = rawStories.filter((s) => s.user_id === userId)
    if (myStories.length === 0) return []

    const typedMyStories: StoryListItem[] = myStories.map((s) => ({
      id: s.id,
      title: s.title,
      content_length: s.content_length,
      theme: s.theme,
      description: s.description,
      contest_id: s.contest_id,
      created_at: s.created_at,
      user_id: s.user_id,
      roast_level: s.roast_level,
    }))

    const allContestStories = rawStories.map((s) => ({
      id: s.id,
      contest_id: s.contest_id,
      user_id: s.user_id,
    }))

    return computeStoriesWithStats(
      typedMyStories,
      allContestStories,
      guesses,
      guessingParticipants,
      userId,
      [activeContest]
    )
  }, [rawStories, guesses, userId, activeContest, guessingParticipants])

  if (contestLoading || storiesLoading || votesLoading || guessesLoading) {
    return (
      <TabContainer title="Результаты">
        <div className="text-center py-8">Ищем результаты...</div>
      </TabContainer>
    )
  }

  if (activeContest?.current_phase !== 'results') {
    return (
      <TabContainer title="Результаты">
        <div className="text-center py-12 text-muted-foreground">
          Результаты будут доступны после завершения голосования.
        </div>
      </TabContainer>
    )
  }

  return (
    <TabContainer title="Результаты">
      <div className="flex flex-col gap-4 w-full max-w-4xl mx-auto">
        <div className="flex justify-between items-center">
          <Button
            variant={showMyResults ? 'default' : 'outline'}
            onClick={() => setShowMyResults(!showMyResults)}
          >
            Мои результаты
          </Button>

          <Button
            variant="outline"
            size="icon"
            onClick={() => setIsTableOpen(true)}
            title="Таблица результатов"
          >
            <Table className="w-4 h-4" />
          </Button>
        </div>

        {showMyResults && (
          <div className="mb-6">
            <MyResults
              storiesArray={myStoriesWithStats}
              isStoriesLoading={storiesLoading || myReviewsLoading}
              myReviewsCount={myReviewsStats?.count}
              myReviewsChars={myReviewsStats?.chars}
              userId={userId}
              onShowResults={(data) => {
                setSelectedStoryData(data)
                setResultsModalOpen(true)
              }}
            />
          </div>
        )}

        <ResultsTableModal
          open={isTableOpen}
          onOpenChange={setIsTableOpen}
          rankedStories={rankedStories}
        />

        <StoryResultsModal
          open={resultsModalOpen}
          onOpenChange={setResultsModalOpen}
          story={selectedStoryData?.story ?? null}
          theme={selectedStoryData?.theme ?? null}
          correctGuesses={selectedStoryData?.correctGuesses ?? 0}
          totalGuesses={selectedStoryData?.totalGuesses ?? 0}
          guessPercent={selectedStoryData?.percent ?? 0}
          reviewsCount={selectedStoryData?.reviewsCount ?? 0}
          userId={userId}
        />

        {rankedStories.length === 0 ? (
          <p className="text-center text-muted-foreground py-8">В этом конкурсе не было работ.</p>
        ) : (
          rankedStories.map((story, index) => {
            const rank = index + 1
            const charCount = story.content_length ?? 0
            const rankBg =
              rank === 1
                ? 'bg-yellow-400'
                : rank === 2
                  ? 'bg-gray-300'
                  : rank === 3
                    ? 'bg-amber-600'
                    : 'bg-transparent'
            const rankText =
              rank === 1
                ? 'text-yellow-800'
                : rank === 2
                  ? 'text-gray-500'
                  : rank === 3
                    ? 'text-orange-900'
                    : 'text-foreground'

            return (
              <div
                key={story.id}
                className="flex flex-col sm:flex-row border rounded-xl overflow-hidden items-stretch"
              >
                <div
                  className={`flex flex-col items-center justify-center w-full sm:w-30 shrink-0 p-4 md:p-6 ${rankBg}`}
                >
                  <span className={`text-4xl font-bold ${rankText}`}>#{rank}</span>
                  <span className={`text-sm mt-1 font-medium ${rankText}`}>
                    {story.totalScore} {pluralize(story.totalScore, 'балл', 'балла', 'баллов')}
                  </span>
                </div>

                <div className="flex-1 flex items-center justify-center p-4 md:p-2">
                  <div className="flex flex-col items-center w-full">
                    <div
                      onClick={() => navigate(`/read/${story.id}`)}
                      className="w-full cursor-pointer hover:bg-primary/10 rounded-lg transition-colors"
                    >
                      <div className="flex flex-col items-center text-center gap-1 m-2">
                        <StoryCardTitle className="text-xl">
                          {story.title || 'Без названия'}
                        </StoryCardTitle>
                        <StoryCardMeta className="items-center">
                          <span>Автор: {getAuthorDisplayName(story.profiles)}</span>
                          <span>
                            {charCount} {pluralize(charCount, 'знак', 'знака', 'знаков')}
                          </span>
                        </StoryCardMeta>
                      </div>
                    </div>

                    {story.topTags.length > 0 && (
                      <div className="w-full pt-3 mt-1 border-t border-border">
                        <div className="flex flex-wrap justify-center gap-2">
                          {story.topTags.map((tag) => (
                            <span
                              key={tag}
                              className="bg-primary text-primary-foreground text-xs px-3 py-1 rounded-full font-medium"
                            >
                              #{tag.replace(/\s+/g, '_')}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })
        )}
      </div>
      <div className="flex flex-col items-center mt-4 pt-6 text-center">
        <p className="text-2xl font-medium text-yellow-500">✨Спасибо за участие!✨</p>
        <p className="text-sm text-muted-foreground mb-2 max-w-xs leading-tight">
          Все тортики розданы, вы же наелись?
        </p>

        <img
          src="/all-result-end.png"
          alt="Тортики в с е"
          className="w-full max-h-100 object-contain rounded-lg"
        />
      </div>
    </TabContainer>
  )
}
