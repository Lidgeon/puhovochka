import { Link } from 'react-router-dom'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { getAuthorDisplayName } from '@/utils/getAuthorDisplayName'
import type { RankedStory } from '@/types/results'

interface ResultsTableModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  rankedStories: RankedStory[]
}

export const ResultsTableModal = ({
  open,
  onOpenChange,
  rankedStories,
}: ResultsTableModalProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] max-w-2xl sm:max-w-4xl max-h-[90vh] overflow-y-auto p-6">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">Таблица результатов</DialogTitle>
        </DialogHeader>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                {/* Место: узкий, по центру */}
                <th className="text-center py-2 px-2 font-semibold whitespace-nowrap w-1">Место</th>
                {/* Баллы: узкий, по центру */}
                <th className="text-center py-2 px-2 font-semibold whitespace-nowrap w-1">Баллы</th>
                {/* Название: по левому краю */}
                <th className="text-left py-2 px-3 font-semibold">Название</th>
                {/* Автор: по левому краю */}
                <th className="text-left py-2 px-3 font-semibold">Автор</th>
              </tr>
            </thead>
            <tbody>
              {rankedStories.map((story, index) => {
                const rank = index + 1
                const authorName = getAuthorDisplayName(story.profiles)

                const rankBg =
                  rank === 1
                    ? 'bg-yellow-400'
                    : rank === 2
                      ? 'bg-gray-300'
                      : rank === 3
                        ? 'bg-amber-600'
                        : 'bg-transparent'

                const rankText =
                  rank === 1
                    ? 'text-yellow-800'
                    : rank === 2
                      ? 'text-gray-500'
                      : rank === 3
                        ? 'text-orange-900'
                        : 'text-foreground'

                return (
                  <tr key={story.id} className="border-b border-border last:border-0">
                    {/* Место */}
                    <td
                      className={`py-2 px-2 font-bold text-center whitespace-nowrap ${rankBg} ${rankText}`}
                    >
                      #{rank}
                    </td>
                    {/* Баллы */}
                    <td className="py-2 px-2 font-medium text-center whitespace-nowrap">
                      {story.totalScore}
                    </td>
                    {/* Название */}
                    <td className="py-2 px-3 text-left">
                      <Link
                        to={`/read/${story.id}`}
                        className="text-primary hover:underline"
                        onClick={() => onOpenChange(false)}
                      >
                        {story.title || 'Без названия'}
                      </Link>
                    </td>
                    {/* Автор */}
                    <td className="py-2 px-3 text-muted-foreground text-left">{authorName}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </DialogContent>
    </Dialog>
  )
}
