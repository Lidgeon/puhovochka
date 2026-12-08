import { StoryCardTitle } from '@/components/storyCard/storyCardTitle'
import { StoryCardDescription } from '@/components/storyCard/storyCardDescription'
import { StoryCardContent } from '@/components/storyCard/storyCardContent'
import { Button } from '@/components/ui/button'
import { pluralize } from '@/utils/pluralize'

import { ChevronLeft, ChevronRight } from 'lucide-react'

interface StoryReaderProps {
  story:
    | {
        title: string | null
        description?: string | null
        content: string | null
      }
    | null
    | undefined
  actions?: React.ReactNode
  onBack: () => void
  backLabel?: string
  backButtonClassName?: string
  onPrev?: () => void
  onNext?: () => void
  hasPrev?: boolean
  hasNext?: boolean
}

export const StoryReader = ({
  story,
  actions,
  onBack,
  backLabel = 'Назад',
  backButtonClassName = 'w-full',
  onPrev,
  onNext,
  hasPrev = false,
  hasNext = false,
}: StoryReaderProps) => {
  const charCount = story?.content?.length ?? 0

  return (
    <div className="max-w-4xl p-6 md:p-10 mx-auto bg-paper rounded-xl text-foreground flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        {/* Заголовок со стрелочками */}
        <div className="flex items-center gap-2">
          {hasPrev && onPrev && (
            <button
              type="button"
              onClick={onPrev}
              className="p-1 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              title="Предыдущий рассказ"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}
          <StoryCardTitle className="text-2xl text-center flex-1">
            {story?.title || 'Без названия'}
          </StoryCardTitle>
          {hasNext && onNext && (
            <button
              type="button"
              onClick={onNext}
              className="p-1 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              title="Следующий рассказ"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}
        </div>
        <p className="text-sm text-muted-foreground text-center">
          {charCount} {pluralize(charCount, 'знак', 'знака', 'знаков')}
        </p>
      </div>

      {story?.description && <StoryCardDescription>{story.description}</StoryCardDescription>}

      <StoryCardContent>{story?.content}</StoryCardContent>

      {actions}

      {/* Нижняя панель: Стрелка влево - ОДНА кнопка Назад - Стрелка вправо */}
      <div className="flex items-center gap-2 mt-4">
        {hasPrev && onPrev && (
          <button
            type="button"
            onClick={onPrev}
            className="p-1 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            title="Предыдущий рассказ"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
        )}

        {/* ВОТ ТА САМАЯ КНОПКА (без outline) */}
        <Button
          className={`${backButtonClassName} flex-1 text-foreground hover:bg-primary/10`}
          variant="outline"
          onClick={onBack}
        >
          {backLabel}
        </Button>

        {hasNext && onNext && (
          <button
            type="button"
            onClick={onNext}
            className="p-1 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            title="Следующий рассказ"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        )}
      </div>
    </div>
  )
}
