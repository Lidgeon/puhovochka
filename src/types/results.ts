import type { Profile } from '@/types'

// Берем только те поля, которые мы реально запрашиваем из базы
export type StoryAuthorProfile = Pick<
  Profile,
  'display_name' | 'vk_guess_name' | 'author_display'
>

export interface StoryWithAuthor {
  id: string
  title: string | null
  description: string | null
  user_id: string
  contest_id: string
  created_at: string
  roast_level: number | null
  content_length: number
  theme: string | null
  is_admin_checked: boolean | null
  profiles: StoryAuthorProfile | null
}

export interface RankedStory extends StoryWithAuthor {
  totalScore: number
  topTags: string[]
  correctGuesses: number
  guessPercentage: number
}