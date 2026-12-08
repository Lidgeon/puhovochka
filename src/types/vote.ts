import type { Story } from './index'

export interface NominatedReadStory {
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
  stories: (Story & { contest_id?: string; description?: string }) | null
}

export interface Guess {
  id: string
  guesser_id: string
  target_profile_id: string
  story_id: string
}

export interface GuessMarker {
  id: string
  guesser_id: string
  target_profile_id: string
  story_id: string
  confidence: string // 'question' | 'possible' | 'certain'
}