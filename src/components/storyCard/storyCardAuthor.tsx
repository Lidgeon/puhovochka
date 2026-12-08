interface StoryCardAuthorProps {
  displayName?: string | null
  vkGuessName?: string | null
  className?: string
}

export const StoryCardAuthor = ({
  displayName,
  vkGuessName,
  className = '',
}: StoryCardAuthorProps) => (
  <span className={className}>
    Автор: {displayName ?? ''}
    {vkGuessName ? ` (${vkGuessName})` : '-'}
  </span>
)
