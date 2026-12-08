import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/api/supabaseClient'
import { Button } from '@/components/ui/button'
import { type Profile } from '@/types'

interface StoryGuessingProps {
  storyId: string
  userId: string
  contestId: string
}

export const StoryGuessing = ({ storyId, userId, contestId }: StoryGuessingProps) => {
  const queryClient = useQueryClient()

  const { data: myParticipation } = useQuery({
    queryKey: ['my_guessing', userId, contestId],
    enabled: !!userId && !!contestId,
    queryFn: async () => {
      const { data } = await supabase
        .from('guessing_participants')
        .select('*')
        .eq('id', userId)
        .eq('contest_id', contestId)
        .maybeSingle()
      return data
    },
  })

  const { data: participants, isLoading: isLoadingParticipants } = useQuery<Profile[]>({
    queryKey: ['contest_participants_profiles', contestId, userId],
    enabled: !!contestId && !!userId,
    queryFn: async () => {
      const { data: idsData, error: idsError } = await supabase
        .from('contest_participants')
        .select('id')
        .eq('contest_id', contestId)
        .neq('id', userId)

      if (idsError) throw idsError
      if (!idsData || idsData.length === 0) return []

      const ids = idsData.map((item) => item.id)

      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('id, display_name, vk_guess_name, nickname')
        .in('id', ids)

      if (profilesError) throw profilesError
      return (profilesData ?? []) as Profile[]
    },
  })

  const { data: myMarkers } = useQuery({
    queryKey: ['my_markers', userId, storyId],
    enabled: !!userId && !!storyId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('guess_markers')
        .select('*')
        .eq('guesser_id', userId)
        .eq('story_id', storyId)
      if (error) throw error
      return data ?? []
    },
  })

  const joinGame = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('guessing_participants').upsert(
        {
          id: userId,
          contest_id: contestId,
        },
        { onConflict: 'id,contest_id', ignoreDuplicates: true }
      )
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        predicate: (query) =>
          query.queryKey.some(
            (part) => typeof part === 'string' && part.toLowerCase().includes('guess')
          ),
      })
    },
  })

  const saveMarker = useMutation({
    mutationFn: async ({ targetId, confidence }: { targetId: string; confidence: string }) => {
      if (confidence === 'none') {
        await supabase
          .from('guess_markers')
          .delete()
          .eq('guesser_id', userId)
          .eq('story_id', storyId)
          .eq('target_profile_id', targetId)
      } else {
        await supabase.from('guess_markers').upsert(
          {
            guesser_id: userId,
            target_profile_id: targetId,
            story_id: storyId,
            confidence,
          },
          { onConflict: 'guesser_id,story_id,target_profile_id' }
        )
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my_markers', userId, storyId] })
    },
  })

  if (!myParticipation) {
    return (
      <div className="flex flex-col items-center justify-center p-4">
        <Button onClick={() => joinGame.mutate()} disabled={joinGame.isPending}>
          Хочу участвовать в угадайке!
        </Button>
      </div>
    )
  }

  if (isLoadingParticipants) {
    return <div className="p-4 text-center text-base text-muted-foreground">Ищем пушочков...</div>
  }

  if (!participants || participants.length === 0) {
    return (
      <div className="p-4 text-center text-base text-muted-foreground">
        Пока никто не участвует в конкурсе.
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col divide-y divide-border rounded-md">
        {participants.map((p) => {
          const marker = myMarkers?.find((m) => m.target_profile_id === p.id)
          return (
            <div key={p.id} className="flex items-center justify-between p-2">
              <span className="text-base font-medium">{p.vk_guess_name || p.display_name}</span>
              <div className="flex gap-1">
                {['question', 'possible', 'certain'].map((conf) => (
                  <button
                    key={conf}
                    onClick={() =>
                      saveMarker.mutate({
                        targetId: p.id,
                        confidence: marker?.confidence === conf ? 'none' : conf,
                      })
                    }
                    className={`w-10 py-1 text-xs rounded transition-colors cursor-pointer ${
                      marker?.confidence === conf
                        ? 'bg-primary text-white'
                        : 'bg-muted hover:bg-primary/10'
                    }`}
                  >
                    {conf === 'question' ? '?' : conf === 'possible' ? '+-' : '100%'}
                  </button>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
