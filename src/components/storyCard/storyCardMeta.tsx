interface StoryCardMetaProps {
  children: React.ReactNode
  className?: string
}

export const StoryCardMeta = ({ children, className = '' }: StoryCardMetaProps) => (
  <div className={`flex flex-col gap-1 text-sm text-muted-foreground mt-2 ${className}`}>
    {children}
  </div>
)
