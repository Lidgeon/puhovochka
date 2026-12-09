import { type StoryAuthorProfile } from "@/types/results"

export const getAuthorDisplayName = (profile: StoryAuthorProfile | null): string => {
  if (!profile) return 'Неизвестный'

  switch (profile.author_display) {
    case 'anonymous':
      return 'Анонимно'
    case 'site':
      return profile.display_name ?? 'Неизвестный'
    case 'chat':
    default:
      return profile.vk_guess_name ?? profile.display_name ?? 'Неизвестный'
  }
}