import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/api/supabaseClient'
import { stringToHash } from '@/utils/stringToHash'
import type { StoryRow } from '@/types/story'

export const useContestStories = (userId: string, contestId?: string) => {
  const { data: stories, isLoading } = useQuery<StoryRow[]>({
    queryKey: ['read_stories', userId, contestId],
    enabled: !!userId && !!contestId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('stories')
        .select('*')
        .neq('user_id', userId)
        .eq('contest_id', contestId!)
      if (error) throw error
      return (data ?? []) as StoryRow[]
    },
  })

  const sortedStories = useMemo(
    () =>
      [...(stories ?? [])].sort((a, b) => {
        const hashA = stringToHash(`${userId}-${a.id}`)
        const hashB = stringToHash(`${userId}-${b.id}`)
        return hashA - hashB
      }),
    [stories, userId]
  )

  return { sortedStories, isLoading }
}