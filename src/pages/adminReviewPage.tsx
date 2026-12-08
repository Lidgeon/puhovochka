import { useParams, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { StoryReader } from '@/components/storyReader'
import { Button } from '@/components/ui/button'
import { TabContainer } from '@/components/tabContainer'
import { supabase } from '@/api/supabaseClient'
import { type Story } from '@/types'

export const AdminReviewPage = () => {
  const { id } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data: story } = useQuery<Story | null>({
    queryKey: ['admin_review_story', id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from('stories').select('*').eq('id', id!).single()
      if (error) throw error
      return data as Story
    },
  })

  const markChecked = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('stories')
        .update({ is_admin_checked: true })
        .eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin_review_story', id] })
      queryClient.invalidateQueries({ queryKey: ['stories'] })
    },
  })

  return (
    <div className="max-w-4xl mx-auto">
      <TabContainer title={story?.title ?? 'Проверка текста'}>
        <StoryReader
          story={story}
          onBack={() => navigate('/admin')}
          backButtonClassName="w-fit"
          actions={
            story?.is_admin_checked ? (
              <span className=" text-green-700 px-2 py-1 rounded-md text-basefont-medium w-fit">
                Проверено
              </span>
            ) : (
              <Button
                variant="default"
                onClick={() => markChecked.mutate()}
                disabled={markChecked.isPending}
              >
                {markChecked.isPending ? 'Сохранение...' : 'Проверено!'}
              </Button>
            )
          }
        />
      </TabContainer>
    </div>
  )
}
