interface StoryCardContentProps {
  children: React.ReactNode
  className?: string
}

export const StoryCardContent = ({ children, className = '' }: StoryCardContentProps) => (
  <p className={`whitespace-pre-wrap wrap-break-word text-base leading-relaxed ${className}`}>
    {children}
  </p>
)
