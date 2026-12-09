export type ContestPhase = 'none' | 'theme_selection' | 'writing' | 'reading' | 'results'

export type RoastLevel = 0 | 1 | 2

export interface ContestSettings {
  id: number
  current_phase: ContestPhase
  current_theme: string | null
}

export interface Profile {
  id: string
  role: string | null
  nickname: string | null
  display_name: string | null
  vk_guess_name: string | null
  avatar_url: string | null
  author_display: string | null
  avatar_x: number | null
  avatar_y: number | null
  status: string
}

export interface Story {
  id: string
  user_id: string
  title: string
  content: string
  description?: string
  created_at: string
  theme: string | null
  is_admin_checked: boolean
  roast_level: RoastLevel | null
}

export interface ReadStory {
  id: string
  user_id: string
  story_id: string
  is_nominated: boolean
  note: string | null
  is_visible_to_author: boolean
  read_at?: string
  theme_rating: string | null
  theme_rating_note: string | null
  review: string | null
}

export interface Vote {
  id: string
  voter_id: string
  story_id: string
  contest_id: string
  score: number
  tags: string[]
  is_submitted: boolean
}

 export  interface UserProfile {
    id: string
    nickname: string
    display_name: string
    status: string
    vk_guess_name: string
  }