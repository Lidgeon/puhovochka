export interface StoryRow {
  id: string
  title: string | null
  content?: string | null // опциональный контент
  content_length?: number // новая колонка длины
  theme: string | null
  description: string | null
  contest_id: string
  created_at: string
  user_id: string
  roast_level: number | null
  is_admin_checked?: boolean | null
}

// Легковесная версия для списков (без content)
export type StoryListItem = Omit<StoryRow, 'content'> & {
  content_length: number
}