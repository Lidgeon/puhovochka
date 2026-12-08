interface StoryCardTitleProps {
  children: React.ReactNode
  className?: string
}

export const StoryCardTitle = ({ children, className = '' }: StoryCardTitleProps) => (
  <h3 className={`font-semibold leading-snug text-xl mb-1 ${className}`}>{children}</h3>
)
