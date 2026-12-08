import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/api/supabaseClient'
import { TabContainer } from '@/components/tabContainer'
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
import { StoryCardTitle } from '@/components/storyCard/storyCardTitle'
import { StoryCardDescription } from '@/components/storyCard/storyCardDescription'
import { StoryCardMeta } from '@/components/storyCard/storyCardMeta'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { pluralize } from '@/utils/pluralize'
import { type Vote } from '@/types'
import type { NominatedReadStory } from '@/types/vote'

export const VotePage = () => {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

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

  const { data: nominatedStories } = useQuery<NominatedReadStory[]>({
    queryKey: ['nominated-stories', userId, activeContest?.id],
    enabled: !!userId && !!activeContest?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('read_stories')
        .select('*, stories(*)')
        .eq('user_id', userId)
        .eq('is_nominated', true)
        .order('read_at', { ascending: true })
      if (error) throw error
      const rows = (data ?? []) as NominatedReadStory[]
      return rows.filter(
        (row) =>
          row.stories && (!row.stories.contest_id || row.stories.contest_id === activeContest?.id)
      )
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

  const { data: participant } = useQuery({
    queryKey: ['contest-participant-vote', userId, activeContest?.id],
    enabled: !!userId && !!activeContest?.id,
    queryFn: async () => {
      const { data } = await supabase
        .from('contest_participants')
        .select('id')
        .eq('id', userId)
        .eq('contest_id', activeContest!.id)
        .maybeSingle()
      return data
    },
  })

  const { data: voteTags } = useQuery({
    queryKey: ['vote_tags'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vote_tags')
        .select('name')
        .order('created_at', { ascending: true })
      if (error) throw error
      return data.map((t) => t.name)
    },
  })

  const submitVotes = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('votes')
        .update({ is_submitted: true })
        .eq('voter_id', userId)
        .eq('contest_id', activeContest?.id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['votes', userId, activeContest?.id] })
      queryClient.invalidateQueries({ queryKey: ['vote', userId] })
    },
  })

  const upsertVote = useMutation({
    mutationFn: async ({
      score,
      tags,
      storyId,
    }: {
      score: number
      tags: string[]
      storyId: string
    }) => {
      if (!activeContest?.id) return
      const { error } = await supabase.from('votes').upsert(
        {
          voter_id: userId,
          story_id: storyId,
          contest_id: activeContest.id,
          score,
          tags,
          is_submitted: false,
        },
        { onConflict: 'voter_id,story_id' }
      )
      if (error) throw error
    },
    onMutate: async (newVote) => {
      if (!activeContest?.id) return { previousVotes: [] }
      await queryClient.cancelQueries({ queryKey: ['votes', userId, activeContest.id] })
      const previousVotes = queryClient.getQueryData<Vote[]>(['votes', userId, activeContest.id])

      queryClient.setQueryData<Vote[]>(['votes', userId, activeContest.id], (old) => {
        if (!old) return old
        const existingIndex = old.findIndex((v) => v.story_id === newVote.storyId)
        if (existingIndex >= 0) {
          const newVotes = [...old]
          newVotes[existingIndex] = {
            ...newVotes[existingIndex],
            score: newVote.score,
            tags: newVote.tags,
          }
          return newVotes
        }
        return [
          ...old,
          {
            id: crypto.randomUUID(),
            voter_id: userId,
            story_id: newVote.storyId,
            contest_id: activeContest.id,
            score: newVote.score,
            tags: newVote.tags,
            is_submitted: false,
          },
        ]
      })
      return { previousVotes }
    },
    onError: (_err, _newVote, context) => {
      if (context?.previousVotes && activeContest?.id) {
        queryClient.setQueryData(['votes', userId, activeContest.id], context.previousVotes)
      }
    },
  })

  if (!participant) {
    return (
      <TabContainer title="Голосовать">
        <div className="text-center py-12 text-muted-foreground">
          Вы не участвуете в текущем конкурсе, поэтому не можете голосовать.
        </div>
      </TabContainer>
    )
  }

  const totalAssigned = (votes ?? []).reduce((sum, vote) => sum + (vote.score ?? 0), 0)
  const remainingVotes = 12 - totalAssigned
  const isSubmitted = (votes ?? []).some((vote) => vote.is_submitted)
  const votesByStoryId = new Map((votes ?? []).map((vote) => [vote.story_id, vote]))
  return (
    <TabContainer title="Голосовать">
      <div className="flex flex-col gap-6 w-full max-w-4xl mx-auto">
        <div className="rounded-xl border p-4 text-center bg-muted/30">
          <p className="text-base font-medium">
            У вас осталось <span className="text-xs font-bold">{remainingVotes}</span> баллов для
            распределения
          </p>
          {isSubmitted && (
            <p className="mt-1 text-sm text-green-600 font-medium">
              Ваши голоса успешно отправлены!
            </p>
          )}
        </div>

        <div className="flex flex-col gap-6">
          {nominatedStories?.map((item) => {
            const storyVote = votesByStoryId.get(item.story_id)
            const currentScore = storyVote?.score ?? 0
            const sumOtherScores = (votes ?? []).reduce(
              (sum, vote) => sum + (vote.story_id === item.story_id ? 0 : (vote.score ?? 0)),
              0
            )
            const maxScore = 12 - sumOtherScores
            const charCount = item.stories?.content?.length ?? 0

            return (
              <div
                key={`${item.id}-${item.story_id}`}
                className="grid grid-cols-1 md:grid-cols-[1.4fr_1fr] gap-2"
              >
                {/* ЛЕВАЯ ЧАСТЬ: Карточка */}
                <div className="flex flex-col gap-2 w-full rounded-xl border p-4 text-left transition-colors">
                  {/* Кликабельная область */}
                  <div
                    onClick={() => navigate(`/read/${item.story_id}?mode=vote`)}
                    className="cursor-pointer hover:bg-primary/10 rounded-lg p-2 -m-2 transition-colors"
                  >
                    <StoryCardTitle>{item.stories?.title || 'Без названия'}</StoryCardTitle>

                    {item.stories?.description && (
                      <StoryCardDescription>{item.stories?.description}</StoryCardDescription>
                    )}

                    <StoryCardMeta>
                      <span>
                        {charCount ?? 0} {pluralize(charCount, 'знак', 'знака', 'знаков')}
                      </span>
                    </StoryCardMeta>
                  </div>

                  {/* Оценка темы с цветной плашкой */}
                  {item.theme_rating_note && (
                    <div className="flex items-stretch gap-3 border-t pt-2">
                      <div
                        className={`w-1 rounded-full shrink-0 ${
                          item.theme_rating === 'green'
                            ? 'bg-green-500'
                            : item.theme_rating === 'yellow'
                              ? 'bg-yellow-500'
                              : item.theme_rating === 'red'
                                ? 'bg-red-500'
                                : 'bg-transparent'
                        }`}
                      />
                      <div className="py-1 flex-1">
                        <p className="text-base leading-snug">{item.theme_rating_note}</p>
                      </div>
                    </div>
                  )}

                  {/* Общая заметка с плашкой */}
                  {item.note && (
                    <div className="flex items-stretch gap-3">
                      <div className="py-1 flex-1">
                        <p className="text-base leading-snug whitespace-pre-wrap wrap-break-word">
                          {item.note}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* ПРАВАЯ ЧАСТЬ: Голосование */}
                <div className="bg-muted/50 p-4 rounded-lg space-y-4">
                  <div className="flex flex-wrap items-center gap-2 text-m">
                    <p className="text-base leading-relaxed">
                      Я ставлю{' '}
                      <select
                        className="h-8 rounded-lg border bg-card px-2 text-sm outline-none disabled:opacity-50 cursor-pointer align-middle"
                        disabled={isSubmitted}
                        value={currentScore}
                        onChange={(event) =>
                          upsertVote.mutate({
                            score: Number(event.target.value),
                            tags: storyVote?.tags ?? [],
                            storyId: item.story_id,
                          })
                        }
                      >
                        {Array.from({ length: maxScore + 1 }, (_, index) => index).map(
                          (scoreValue) => (
                            <option key={scoreValue} value={scoreValue}>
                              {scoreValue}
                            </option>
                          )
                        )}
                      </select>
                      {'  '}
                      баллов, потому что
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    {voteTags?.map((tag) => (
                      <div key={tag} className="flex items-center gap-2">
                        <Checkbox
                          id={`${item.story_id}-${tag}`}
                          className="cursor-pointer"
                          checked={storyVote?.tags?.includes(tag) ?? false}
                          disabled={isSubmitted}
                          onCheckedChange={(checked) => {
                            const currentTags = storyVote?.tags ?? []
                            const nextTags = checked
                              ? [...currentTags, tag]
                              : currentTags.filter((item) => item !== tag)
                            upsertVote.mutate({
                              score: currentScore,
                              tags: nextTags,
                              storyId: item.story_id,
                            })
                          }}
                        />
                        <label htmlFor={`${item.story_id}-${tag}`} className="text-sm select-none">
                          {tag}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              variant="default"
              size="lg"
              className="w-full h-12 text-sm font-semibold mt-4"
              disabled={remainingVotes !== 0 || isSubmitted || upsertVote.isPending}
            >
              {isSubmitted ? 'Голоса засчитаны' : 'Проголосовать!'}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle className="text-xl font-bold">Точно?</AlertDialogTitle>
              <AlertDialogDescription>
                После подтверждения изменить оценки будет нельзя!
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Отмена</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => submitVotes.mutate()}
                disabled={submitVotes.isPending}
              >
                Проголосовать!
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </TabContainer>
  )
}
