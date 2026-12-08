interface StoryCardDescriptionProps {
  children: React.ReactNode
  className?: string
}

export const StoryCardDescription = ({ children, className = '' }: StoryCardDescriptionProps) => (
  <p className={`mb-4 text-base text-muted-foreground line-clamp-2 leading-snug ${className}`}>
    {children}
  </p>
)
