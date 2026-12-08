import { memo } from 'react'
import { StoryCardTitle } from './storyCard/storyCardTitle'
import { StoryCardDescription } from './storyCard/storyCardDescription'
import { StoryCardMeta } from './storyCard/storyCardMeta'

type CheckStatus = 'checked' | 'unchecked'

interface StoryCardProps {
  title: string | null
  description?: string | null
  theme?: string | null
  authorDisplayName?: string | null
  authorVkName?: string | null
  charCount: number
  charCountLabel?: string
  checkStatus?: CheckStatus
  onClick?: () => void
  actions?: React.ReactNode
  sideActions?: React.ReactNode
}

export const StoryCard = memo(function StoryCard({
  title,
  description,
  theme,
  authorDisplayName,
  authorVkName,
  charCount,
  charCountLabel = 'знаков',
  checkStatus,
  onClick,
  actions,
  sideActions,
}: StoryCardProps) {
  return (
    <div
      onClick={onClick}
      // Убрали p-4 отсюда, добавили overflow-hidden
      className="flex flex-row w-full rounded-xl border border-border text-left transition-colors overflow-hidden bg-card"
    >
      {/* Левая колонка: контент + футер с actions */}
      <div className="flex flex-1 flex-col gap-3 min-w-0 p-4">
        <div className="flex-1 cursor-pointer hover:bg-primary/10 rounded-lg p-2 -m-2 transition-colors">
          <StoryCardTitle>{title || 'Без названия'}</StoryCardTitle>

          {description && <StoryCardDescription>{description}</StoryCardDescription>}

          <StoryCardMeta>
            {authorDisplayName !== undefined && (
              <span>
                Автор: {authorDisplayName}
                {authorVkName ? ` (${authorVkName})` : ''}
              </span>
            )}
            <span>
              {charCount} {charCountLabel}
            </span>
            {theme !== undefined && <span>Тема: {theme ?? '-'}</span>}
          </StoryCardMeta>
        </div>

        {actions && (
          <div
            className="flex w-full items-center gap-2 border-t border-border/50 pt-3 mt-1"
            onClick={(e) => e.stopPropagation()}
          >
            {checkStatus === 'checked' && (
              <span className="rounded-md px-2 py-0.5 text-xs font-medium text-green-700 bg-green-100/10">
                Проверено
              </span>
            )}
            {checkStatus === 'unchecked' && (
              <span className="rounded-md px-2 py-0.5 text-xs font-medium text-red-700 bg-red-100/10">
                Не проверено!
              </span>
            )}

            <div className="flex-1">{actions}</div>
          </div>
        )}
      </div>

      {/* Правая колонка: только трофей, на всю высоту */}
      {sideActions && (
        <div
          // Добавили overflow-hidden
          className="flex shrink-0 self-stretch border-l border-border/50 overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {sideActions}
        </div>
      )}
    </div>
  )
})
