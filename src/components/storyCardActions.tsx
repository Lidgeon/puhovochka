import { Button } from '@/components/ui/button'
import { Edit, Trash2, Trophy, Flame } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alertDialog'
import type { RoastLevel } from '@/types'
import { ROAST_OPTIONS } from '@/constants/roast'

interface StoryCardActionsProps {
  storyTitle: string
  onEdit?: () => void
  onDelete?: () => void
  onShowResults?: () => void
  roastLevel?: RoastLevel | null
}

export const StoryCardActions = ({
  storyTitle,
  onEdit,
  onDelete,
  onShowResults,
  roastLevel,
}: StoryCardActionsProps) => (
  <div className="flex w-full items-center">
    {roastLevel !== undefined &&
      roastLevel !== null &&
      (() => {
        const option = ROAST_OPTIONS.find((o) => o.level === roastLevel)
        if (!option) return null
        return (
          <span title={`Уровень прожарки: ${option.title}`}>
            <Flame className={`w-6 h-6 ${option.color}`} />
          </span>
        )
      })()}
    <div className="ml-auto flex gap-2 mt-2">
      {onEdit && (
        <Button variant="outline" size="icon" onClick={onEdit}>
          <Edit className="w-4 h-4" />
        </Button>
      )}
      {onShowResults && (
        <Button variant="outline" size="icon" onClick={onShowResults}>
          <Trophy className="w-4 h-4" />
        </Button>
      )}
      {onDelete && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" size="icon">
              <Trash2 className="w-4 h-4 text-white" />
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Удалить рассказ?</AlertDialogTitle>
              <AlertDialogDescription>
                Вы уверены, что хотите удалить рассказ "{storyTitle}"? Это действие нельзя отменить.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Отмена</AlertDialogCancel>
              <AlertDialogAction
                onClick={onDelete}
                className="bg-red-500 text-white hover:bg-red-600"
              >
                Удалить
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  </div>
)
