import { useState } from 'react'
import { useNavigate, Navigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/api/supabaseClient'
import { TabContainer } from '@/components/tabContainer'
import { StoryCardTitle } from '@/components/storyCard/storyCardTitle'
import { StoryCardDescription } from '@/components/storyCard/storyCardDescription'
import { StoryCardMeta } from '@/components/storyCard/storyCardMeta'
import { pluralize } from '@/utils/pluralize'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { type Profile, type Story, type ReadStory } from '@/types'
import type { Guess, GuessMarker } from '@/types/vote'
import { stringToHash } from '@/utils/stringToHash'
import { Table } from 'lucide-react' // Иконка таблицы
import { Button } from '@/components/ui/button'
import { GuessTableModal } from '@/components/guessTableModal'

export const GuessPage = () => {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [isTableOpen, setIsTableOpen] = useState(false)

  const { data: session } = useQuery({
    queryKey: ['session'],
    queryFn: async () => (await supabase.auth.getSession()).data.session,
  })
  const userId = session?.user?.id ?? ''

  const { data: activeContest } = useQuery({
    queryKey: ['active-contest'],
    queryFn: async () => {
      const { data } = await supabase.from('contests').select('*').eq('is_active', true).single()
      return data
    },
  })

  const { data: myGuessing, isLoading: isGuessingLoading } = useQuery({
    queryKey: ['my_guessing', userId, activeContest?.id],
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

  const { data: contestStories } = useQuery<Story[]>({
    queryKey: ['guess-stories', activeContest?.id, userId],
    enabled: !!activeContest?.id && !!userId && !!myGuessing,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('stories')
        .select('*')
        .eq('contest_id', activeContest!.id)
        .neq('user_id', userId)
        .order('created_at', { ascending: true })
      if (error) throw error
      return (data ?? []) as Story[]
    },
  })

  const { data: readStoriesData } = useQuery<ReadStory[]>({
    queryKey: ['read_stories_guess', userId],
    enabled: !!userId && !!activeContest?.id && !!myGuessing,
    queryFn: async () => {
      const { data, error } = await supabase.from('read_stories').select('*').eq('user_id', userId)
      if (error) throw error
      return (data ?? []) as ReadStory[]
    },
  })

  const { data: guessingParticipants } = useQuery<Profile[]>({
    queryKey: ['contest_participants_profiles', activeContest?.id, userId],
    enabled: !!activeContest?.id && !!userId && !!myGuessing,
    queryFn: async () => {
      const { data: idsData } = await supabase
        .from('contest_participants')
        .select('id')
        .eq('contest_id', activeContest!.id)
        .neq('id', userId)
      if (!idsData || idsData.length === 0) return []
      const ids = idsData.map((item) => item.id)
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, display_name, vk_guess_name, nickname')
        .in('id', ids)
      return (profilesData ?? []) as Profile[]
    },
  })

  const { data: allMarkers } = useQuery<GuessMarker[]>({
    queryKey: ['all_my_markers', userId, activeContest?.id],
    enabled: !!userId && !!activeContest?.id && !!myGuessing,
    queryFn: async () => {
      const { data } = await supabase.from('guess_markers').select('*').eq('guesser_id', userId)
      return data ?? []
    },
  })

  const { data: allMyGuesses } = useQuery<Guess[]>({
    queryKey: ['all_my_guesses', userId, activeContest?.id],
    enabled: !!userId && !!activeContest?.id && !!myGuessing,
    queryFn: async () => {
      const { data } = await supabase.from('guesses').select('*').eq('guesser_id', userId)
      return (data ?? []) as Guess[]
    },
  })

  const saveGuess = useMutation({
    mutationFn: async ({ targetId, storyId }: { targetId: string; storyId: string }) => {
      if (!targetId || targetId === 'none') {
        await supabase.from('guesses').delete().eq('guesser_id', userId).eq('story_id', storyId)
      } else {
        await supabase.from('guesses').upsert(
          {
            guesser_id: userId,
            target_profile_id: targetId,
            story_id: storyId,
          },
          { onConflict: 'guesser_id,story_id' }
        )
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['all_my_guesses'] }),
  })

  // Ждём, пока загрузится activeContest и myGuessing
  if (!activeContest || isGuessingLoading) {
    return (
      <TabContainer title="Угадывать">
        <div className="flex items-center justify-center py-12">
          <p className="text-muted-foreground">Загрузка...</p>
        </div>
      </TabContainer>
    )
  }

  // Редирект только если загрузка завершена и пользователь точно не участвует
  if (!myGuessing) return <Navigate to="/vote" replace />

  const sortedContestStories = [...(contestStories ?? [])].sort((a, b) => {
    const hashA = stringToHash(`${userId}-${a.id}`)
    const hashB = stringToHash(`${userId}-${b.id}`)
    return hashA - hashB
  })

  return (
    <TabContainer title="Угадывать">
      <div className="flex flex-col gap-6 w-full max-w-4xl mx-auto">
        <div className="flex justify-end">
          <Button
            variant="outline"
            onClick={() => setIsTableOpen(true)}
            className="gap-2"
            size="icon"
            title="Таблица догадок"
          >
            <Table className="w-4 h-4" />
          </Button>
        </div>
        <div className="flex flex-col gap-6">
          {sortedContestStories.map((item) => {
            const readData = readStoriesData?.find((r) => r.story_id === item.id)
            const charCount = item.content?.length ?? 0
            // Ищем твою догадку и маркеры
            const currentGuess = allMyGuesses?.find((g) => g.story_id === item.id)
            const storyMarkers = allMarkers?.filter((m) => m.story_id === item.id) ?? []

            return (
              <div key={item.id} className="grid grid-cols-1 md:grid-cols-[1.4fr_1fr] gap-2">
                {/* ЛЕВАЯ ЧАСТЬ: Карточка (точь-в-точь как в голосовании) */}
                <div className="flex flex-col gap-2 w-full rounded-xl border p-4 text-left transition-colors">
                  <div
                    onClick={() => navigate(`/read/${item.id}?from=guess`)}
                    className="cursor-pointer hover:bg-primary/10 rounded-lg p-2 -m-2 transition-colors"
                  >
                    <StoryCardTitle>{item.title || 'Без названия'}</StoryCardTitle>
                    {item.description && (
                      <StoryCardDescription>{item.description}</StoryCardDescription>
                    )}
                    <StoryCardMeta>
                      <span>
                        {charCount} {pluralize(charCount, 'знак', 'знака', 'знаков')}
                      </span>
                    </StoryCardMeta>
                    {readData?.note && (
                      <div className="flex items-stretch gap-3">
                        <div className="py-1 flex-1">
                          <p className="text-base leading-snug whitespace-pre-wrap wrap-break-word">
                            {readData.note}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* ПРАВАЯ ЧАСТЬ: Только селект (как был) */}
                <div className="bg-muted/50 p-4 rounded-lg flex flex-col justify-center">
                  <p className="text-sm font-medium mb-2">Кто автор этого рассказа?</p>
                  <Select
                    value={currentGuess?.target_profile_id || 'none'}
                    onValueChange={(targetId) => saveGuess.mutate({ targetId, storyId: item.id })}
                  >
                    <SelectTrigger className="h-8 w-full rounded-lg border border-input bg-card px-2 text-sm">
                      <SelectValue placeholder="Не выбран" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Не выбран</SelectItem>
                      {guessingParticipants?.map((p) => {
                        const isUsedElsewhere = allMyGuesses?.some(
                          (g) => g.story_id !== item.id && g.target_profile_id === p.id
                        )
                        const marker = storyMarkers.find((m) => m.target_profile_id === p.id)

                        return (
                          <SelectItem key={p.id} value={p.id}>
                            <div className="flex items-center gap-2">
                              <span className={isUsedElsewhere ? 'line-through text-primary' : ''}>
                                {p.vk_guess_name || p.display_name}
                              </span>
                              {marker && (
                                <span
                                  className={`inline-flex items-center justify-center w-10 h-6 rounded text-xs bg-muted-foreground/10`}
                                >
                                  {marker.confidence === 'question'
                                    ? '?'
                                    : marker.confidence === 'possible'
                                      ? '+-'
                                      : '100%'}
                                </span>
                              )}
                            </div>
                          </SelectItem>
                        )
                      })}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )
          })}
        </div>
      </div>
      <GuessTableModal
        open={isTableOpen}
        onOpenChange={setIsTableOpen}
        stories={sortedContestStories}
        participants={guessingParticipants ?? []}
        guesses={allMyGuesses ?? []}
        markers={allMarkers ?? []}
      />
    </TabContainer>
  )
}
