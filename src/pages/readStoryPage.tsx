import { useEffect } from 'react'
import { useNavigate, useSearchParams, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { StoryReader } from '@/components/storyReader'
import { StoryActivity } from '@/modules/storyActivity'
import { Button } from '@/components/ui/button'
import { TabContainer } from '@/components/tabContainer'
import { supabase } from '@/api/supabaseClient'
import { type Story, type ReadStory, type Vote } from '@/types'
import { useContestStories } from '@/utils/useContestStories'

export const ReadStoryPage = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const queryClient = useQueryClient()

  const isVoteMode = searchParams.get('mode') === 'vote'
  const isFromWrite = searchParams.get('from') === 'write'
  const isFromGuess = searchParams.get('from') === 'guess'

  const { data: session } = useQuery({
    queryKey: ['session'],
    queryFn: async () => (await supabase.auth.getSession()).data.session,
  })
  const userId = session?.user?.id ?? ''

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

  const { data: story } = useQuery<Story | null>({
    queryKey: ['story', id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from('stories').select('*').eq('id', id!).single()
      if (error) throw error
      return data as Story
    },
  })

  const { sortedStories } = useContestStories(userId, activeContest?.id)

  const currentIndex = sortedStories.findIndex((s) => s.id === id)
  const prevStory = currentIndex > 0 ? sortedStories[currentIndex - 1] : null
  const nextStory =
    currentIndex >= 0 && currentIndex < sortedStories.length - 1
      ? sortedStories[currentIndex + 1]
      : null

  const { data: participant } = useQuery({
    queryKey: ['contest_participant', userId, activeContest?.id],
    enabled: !!userId && !!activeContest?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('contest_participants')
        .select('*')
        .eq('id', userId)
        .eq('contest_id', activeContest?.id)
        .maybeSingle()
      if (error) throw error
      return data
    },
  })

  const { data: readStory } = useQuery<ReadStory | null>({
    queryKey: ['read_story', userId, id],
    enabled: !!userId && !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('read_stories')
        .select('*')
        .eq('user_id', userId)
        .eq('story_id', id!)
        .maybeSingle()
      if (error) throw error
      return (data as ReadStory) ?? null
    },
  })

  const { data: votes } = useQuery<Vote[]>({
    queryKey: ['votes', userId, activeContest?.id],
    enabled: !!userId && !!activeContest?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('votes')
        .select('*')
        .eq('voter_id', userId)
        .eq('contest_id', activeContest?.id)
      if (error) throw error
      return (data ?? []) as Vote[]
    },
  })

  const { data: myGuessing } = useQuery({
    queryKey: ['my_guessing_read', userId, activeContest?.id],
    enabled: !!userId && !!activeContest?.id,
    queryFn: async () => {
      const { data } = await supabase
        .from('guessing_participants')
        .select('*')
        .eq('id', userId)
        .eq('contest_id', activeContest!.id)
        .maybeSingle()
      return data
    },
  })

  const isSubmitted = (votes ?? []).some((vote) => vote.is_submitted)
  const isAuthor = story?.user_id === userId
  const isParticipant = !!participant
  const isGuessing = !!myGuessing
  const isResultsPhase = activeContest?.current_phase === 'results'

  // ✅ Листание: replace вместо push + сохраняем query-параметры.
  // История остаётся "лист → текущий рассказ", поэтому navigate(-1) ведёт на лист.
  const goToStory = (storyId: string) => {
    const query = searchParams.toString()
    navigate(`/read/${storyId}${query ? `?${query}` : ''}`, { replace: true })
  }

  // ✅ Назад: сначала явные точки входа, потом история,
  // а если рассказ открыт по прямой ссылке (истории нет) — на лист.
  const handleBack = () => {
    if (isVoteMode) navigate('/vote')
    else if (isFromWrite) navigate('/write')
    else if (isFromGuess) navigate('/guess')
    else if (window.history.state?.idx > 0) navigate(-1)
    else navigate('/read')
  }

  // Новый рассказ — начинаем читать с начала, а не с середины простыни
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [id])

  const markRead = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('read_stories')
        .insert({ user_id: userId, story_id: id })
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['read_story', userId, id] }),
  })

  const toggleNominate = useMutation({
    mutationFn: async (value: boolean) => {
      const { error } = await supabase
        .from('read_stories')
        .update({ is_nominated: value })
        .eq('user_id', userId)
        .eq('story_id', id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['read_story', userId, id] })
      queryClient.invalidateQueries({ queryKey: ['nominated-stories'] })
    },
  })

  const saveNote = useMutation({
    mutationFn: async (note: string) => {
      const { error } = await supabase
        .from('read_stories')
        .update({ note })
        .eq('user_id', userId)
        .eq('story_id', id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['read_story', userId, id] })
      queryClient.invalidateQueries({ queryKey: ['nominated-stories'] })
    },
  })

  const deleteNote = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('read_stories')
        .update({ note: null })
        .eq('user_id', userId)
        .eq('story_id', id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['read_story', userId, id] })
      queryClient.invalidateQueries({ queryKey: ['nominated-stories'] })
    },
  })

  const saveThemeRating = useMutation({
    mutationFn: async ({ note, rating }: { note: string; rating: string | null }) => {
      const { error } = await supabase
        .from('read_stories')
        .update({
          theme_rating_note: note || null,
          theme_rating: rating,
        })
        .eq('user_id', userId)
        .eq('story_id', id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['read_story', userId, id] })
      queryClient.invalidateQueries({ queryKey: ['nominated-stories'] })
    },
  })

  const saveReview = useMutation({
    mutationFn: async (review: string) => {
      const { error } = await supabase
        .from('read_stories')
        .update({ review: review || null })
        .eq('user_id', userId)
        .eq('story_id', id)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['read_story', userId, id] }),
  })

  return (
    <TabContainer title={story?.title ?? 'Чтение'}>
      <StoryReader
        story={story}
        onBack={handleBack}
        onPrev={prevStory ? () => goToStory(prevStory.id) : undefined}
        onNext={nextStory ? () => goToStory(nextStory.id) : undefined}
        hasPrev={!!prevStory}
        hasNext={!!nextStory}
        actions={
          isParticipant && !isAuthor && !isResultsPhase ? (
            !readStory ? (
              <Button
                onClick={() => markRead.mutate()}
                disabled={markRead.isPending}
                className="w-full"
              >
                {markRead.isPending ? 'Сохранение...' : 'Я прочитал'}
              </Button>
            ) : (
              <StoryActivity
                readStory={readStory}
                roastLevel={story?.roast_level ?? null}
                contestId={activeContest?.id ?? ''}
                onToggleNominate={(val) => toggleNominate.mutate(val)}
                onSaveNote={(note) => saveNote.mutate(note)}
                onDeleteNote={() => deleteNote.mutate()}
                onSaveThemeRating={(note, rating) => saveThemeRating.mutate({ note, rating })}
                onSaveReview={(review) => saveReview.mutate(review)}
                isNotePending={saveNote.isPending || deleteNote.isPending}
                isRatingPending={saveThemeRating.isPending}
                isReviewPending={saveReview.isPending}
                isSubmitted={isSubmitted}
                isGuessing={isGuessing}
              />
            )
          ) : null
        }
      />
    </TabContainer>
  )
}
