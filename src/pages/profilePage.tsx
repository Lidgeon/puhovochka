import { useCallback, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { RefreshCw } from 'lucide-react'

import { StoryResultsModal } from '@/components/storyResultsModal'
import { TabContainer } from '@/components/tabContainer'
import { UserAvatar } from '@/components/userAvatar'
import { supabase } from '@/api/supabaseClient'
import { MyResults, type StoryWithStats, type StoryResultModalData } from '@/components/myResults'
import { computeStoriesWithStats } from '@/utils/statsCalculator'
import { CountdownTimer } from '@/components/countdownTimer'

import type { Profile } from '@/types'
import type { StoryListItem } from '@/types/story'

import { CONTEST_STAGES } from '@/constants/contest'

export const ProfilePage = () => {
  const [resultsModalOpen, setResultsModalOpen] = useState(false)
  // 👇 Строгий тип вместо any
  const [selectedStoryData, setSelectedStoryData] = useState<StoryResultModalData | null>(null)

  const queryClient = useQueryClient()

  const { data: session } = useQuery({
    queryKey: ['session'],
    staleTime: 1000 * 60 * 5,
    queryFn: async () => (await supabase.auth.getSession()).data.session,
  })

  const userId = session?.user?.id ?? ''

  const { data: profile } = useQuery<Profile | null>({
    queryKey: ['profile', userId],
    enabled: !!userId,
    staleTime: 1000 * 60 * 10,
    queryFn: async () => {
      const { data } = await supabase
        .from('profiles')
        .select('nickname, display_name, vk_guess_name, avatar_url, avatar_x, avatar_y')
        .eq('id', userId)
        .single()
      return (data as Profile) ?? null
    },
  })

  const { data: activeContest } = useQuery({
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

  const { data: myStories, isLoading: isStoriesLoading } = useQuery<StoryListItem[]>({
    queryKey: ['my_stories', userId],
    enabled: !!userId,
    staleTime: 1000 * 60,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('stories')
        .select(
          'id, title, theme, description, contest_id, created_at, user_id, roast_level, content_length'
        )
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
      if (error) throw error
      return (data ?? []) as StoryListItem[]
    },
  })

  const { data: myReviewsStats } = useQuery({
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

  const { data: storiesWithStats, isLoading: isStatsLoading } = useQuery<StoryWithStats[]>({
    queryKey: ['profile_stories_with_stats', userId, activeContest?.id],
    enabled: !!userId && !!myStories && myStories.length > 0,
    staleTime: 1000 * 60,
    queryFn: async () => {
      const stories = myStories!
      const contestIds = [...new Set(stories.map((s) => s.contest_id).filter(Boolean))] as string[]

      const { data: contests } = await supabase
        .from('contests')
        .select('id, theme, is_active, current_phase')
        .in('id', contestIds)
      const { data: allContestStories } = await supabase
        .from('stories')
        .select('id, contest_id, user_id')
        .in('contest_id', contestIds)

      const allStoryIds = (allContestStories ?? []).map((s) => s.id)

      // 👇 Строгая типизация для запроса
      const { data: allGuesses } =
        allStoryIds.length > 0
          ? await supabase
              .from('guesses')
              .select('story_id, guesser_id, target_profile_id')
              .in('story_id', allStoryIds)
          : { data: [] as { story_id: string; guesser_id: string; target_profile_id: string }[] }

      const { data: guessingParticipants } =
        contestIds.length > 0
          ? await supabase
              .from('guessing_participants')
              .select('contest_id, id')
              .in('contest_id', contestIds)
          : { data: [] as { contest_id: string; id: string }[] }

      return computeStoriesWithStats(
        stories,
        allContestStories ?? [],
        allGuesses ?? [], // 👈 Убрали as any
        guessingParticipants ?? [],
        userId,
        contests ?? []
      )
    },
  })

  const { data: participant } = useQuery({
    queryKey: ['contest_participant_profile', userId, activeContest?.id],
    enabled: !!userId && !!activeContest?.id,
    staleTime: 1000 * 60 * 5,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('contest_participants')
        .select('*')
        .eq('id', userId)
        .eq('contest_id', activeContest!.id)
        .maybeSingle()
      if (error) throw error
      return data
    },
  })

  const storiesArray = useMemo(() => storiesWithStats ?? [], [storiesWithStats])

  // 👇 Строгий тип
  const handleShowResults = useCallback((data: StoryResultModalData) => {
    setSelectedStoryData(data)
    setResultsModalOpen(true)
  }, [])

  const updateAvatar = useMutation({
    mutationFn: async () => {
      const newX = Math.floor(Math.random() * 1181)
      const newY = Math.floor(Math.random() * 621)
      const { error } = await supabase
        .from('profiles')
        .update({ avatar_x: newX, avatar_y: newY, avatar_url: null })
        .eq('id', userId)
      if (error) throw error
      return { newX, newY }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile', userId] })
      queryClient.invalidateQueries({
        queryKey: ['profile_stories_with_stats', userId, activeContest?.id],
      })
    },
  })

  const displayName = profile?.display_name ?? ''
  const vkGuessName = profile?.vk_guess_name ?? ''
  const phase = activeContest?.current_phase ?? 'none'
  const theme = activeContest?.theme ?? '-'
  const stageLabel = CONTEST_STAGES[phase as keyof typeof CONTEST_STAGES] ?? 'Не определён'

  return (
    <TabContainer title="Профиль">
      <div className="flex flex-col gap-8 max-w-4xl mx-auto w-full">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
          <div className="relative shrink-0 w-24 h-24">
            {profile ? (
              <UserAvatar profile={profile} />
            ) : (
              <div className="w-24 h-24 rounded-full bg-muted" />
            )}
            <button
              type="button"
              onClick={() => updateAvatar.mutate()}
              disabled={updateAvatar.isPending}
              className="absolute bottom-0 right-0 bg-white/60 rounded-full p-1 shadow-sm hover:bg-white/80 transition-colors cursor-pointer z-10"
            >
              <RefreshCw
                className={`w-4 h-4 text-black/60 ${updateAvatar.isPending ? 'animate-spin' : ''}`}
                strokeWidth={3}
              />
            </button>
          </div>

          <div className="flex flex-col text-center sm:text-left flex-1">
            <p className="text-xl font-semibold">Гнездо, где пушится {displayName}</p>
            <p className="text-muted-foreground">Для угадайки ты {vkGuessName}</p>
            <div className="flex mt-2 flex-col text-center items-center sm:items-start text-sm flex-1">
              <span className="text-muted-foreground flex items-center gap-2">
                Этап: <span className="text-foreground font-medium">{stageLabel}</span>
                {activeContest?.timer_end && (
                  <span className="px-2 pflex items-center text-xs">
                    <CountdownTimer endsAt={activeContest.timer_end} />
                  </span>
                )}
              </span>
              <span className="text-muted-foreground">
                Тема: <span className="text-foreground font-medium">{theme}</span>
              </span>
            </div>
          </div>

          {!!participant && (
            <span className="shrink-0 rounded-md px-1 py-1 text-sm font-medium text-green-500 self-center sm:self-start">
              Вы участник!
            </span>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <h3 className="text-xl font-semibold text-center">Мои результаты</h3>
          <MyResults
            storiesArray={storiesArray}
            isStoriesLoading={isStoriesLoading || isStatsLoading}
            myReviewsCount={myReviewsStats?.count}
            myReviewsChars={myReviewsStats?.chars}
            userId={userId}
            onShowResults={handleShowResults}
          />
        </div>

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
      </div>
    </TabContainer>
  )
}
