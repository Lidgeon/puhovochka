import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { TabContainer } from '@/components/tabContainer'
import { Button } from '@/components/ui/button'
import { PlusIcon } from 'lucide-react'
import { StoryFormModal } from '@/modules/write/storyFormModal'
import { StoryCard } from '@/components/storyCard'
import { StoryCardActions } from '@/components/storyCardActions'
import { supabase } from '@/api/supabaseClient'
import { useNavigate } from 'react-router-dom'
import type { StoryRow } from '@/types/story'
import { CONTEST_STAGES } from '@/constants/contest'
import { type ContestPhase } from '@/types'

export const WritePage = () => {
  const queryClient = useQueryClient()
  const { data: activeContest, isLoading: contestLoading } = useQuery({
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
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingStory, setEditingStory] = useState<StoryRow | null>(null)
  const navigate = useNavigate()

  const { data: userData, isLoading } = useQuery({
    queryKey: ['current-user'],
    queryFn: async () => {
      const { data, error } = await supabase.auth.getUser()
      if (error) throw error
      return data.user
    },
  })

  const userId = userData?.id ?? ''

  const { data: participantData } = useQuery({
    queryKey: ['contest-participant', userId, activeContest?.id],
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

  const { data: stories } = useQuery<StoryRow[]>({
    queryKey: ['user-stories', userId],
    enabled: !!userId && !!participantData && !contestLoading,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('stories')
        .select('id, title, content, description, user_id, roast_level')
        .eq('user_id', userId)
        .eq('contest_id', activeContest?.id)
      if (error) throw error
      return (data ?? []) as StoryRow[]
    },
  })

  const addParticipantMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('contest_participants')
        .insert({ id: userId, contest_id: activeContest?.id })
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['contest-participant', userId, activeContest?.id],
      })
    },
    onError: (error) => {
      alert('Ошибка при вступлении: ' + error.message)
    },
  })

  const deleteStoryMutation = useMutation({
    mutationFn: async (storyId: string) => {
      const { error } = await supabase.from('stories').delete().eq('id', storyId)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-stories', userId] })
    },
  })

  if (isLoading) return null

  if (activeContest?.current_phase !== 'writing') {
    return (
      <TabContainer title="Писать">
        <div className="flex flex-col items-center justify-center w-full py-12 text-center">
          <p className="text-base font-medium text-muted-foreground">
            Прием работ закрыт. Сейчас идет этап:{' '}
            {CONTEST_STAGES[activeContest?.current_phase as ContestPhase] || 'ожидание'}
          </p>
          <p className="text-base text-muted-foreground mt-2">
            Вы не можете вступить в конкурс или изменить текст на этом этапе
          </p>
        </div>
      </TabContainer>
    )
  }

  if (!participantData) {
    return (
      <TabContainer title="Писать">
        <div className="flex flex-col items-center justify-center w-full">
          <Button
            onClick={() => addParticipantMutation.mutate()}
            disabled={addParticipantMutation.isPending}
            size="lg"
          >
            {addParticipantMutation.isPending ? 'Загрузка...' : 'Я участвую!'}
          </Button>
        </div>
      </TabContainer>
    )
  }

  if (!stories || stories.length === 0) {
    return (
      <TabContainer title="Писать">
        <div className="flex  flex-col items-center justify-center w-full">
          <button
            onClick={() => {
              setEditingStory(null)
              setIsModalOpen(true)
            }}
            className="w-full max-w-4xl min-h-30 border-2 border-dashed border-muted-foreground/30 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:bg-primary/10 transition-colors"
          >
            <PlusIcon className="w-12 h-12 text-muted-foreground mb-2" />
            <span className="text-muted-foreground text-base">Добавить рассказ</span>
          </button>
          <StoryFormModal
            open={isModalOpen}
            onOpenChange={setIsModalOpen}
            story={
              editingStory as {
                id: string
                title: string | null
                content: string | null
                description?: string | null | undefined
                roast_level?: import('@/types').RoastLevel | null
              } | null
            }
            currentTheme={activeContest?.theme ?? null}
            userId={userId}
            contestId={activeContest?.id}
            onSuccess={() => {
              queryClient.invalidateQueries({ queryKey: ['user-stories', userId] })
              setIsModalOpen(false)
            }}
          />
        </div>
      </TabContainer>
    )
  }

  return (
    <TabContainer title="Писать">
      <div className="max-w-4xl mx-auto w-full flex flex-col gap-3">
        {stories.map((story) => (
          <StoryCard
            key={story.id}
            title={story.title}
            description={story.description}
            charCount={story.content?.length ?? 0}
            onClick={() => navigate(`/read/${story.id}?from=write`)}
            actions={
              <StoryCardActions
                storyTitle={story.title ?? ''}
                roastLevel={story.roast_level as import('@/types').RoastLevel | null}
                onEdit={() => {
                  setEditingStory(story)
                  setIsModalOpen(true)
                }}
                onDelete={() => deleteStoryMutation.mutate(story.id)}
              />
            }
          />
        ))}
      </div>

      <StoryFormModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        story={
          editingStory as {
            id: string
            title: string | null
            content: string | null
            description?: string | null | undefined
            roast_level?: import('@/types').RoastLevel | null
          } | null
        }
        currentTheme={activeContest?.theme ?? null}
        userId={userId}
        contestId={activeContest?.id}
        onSuccess={() => {
          queryClient.invalidateQueries({ queryKey: ['user-stories', userId] })
          setIsModalOpen(false)
        }}
      />
    </TabContainer>
  )
}
