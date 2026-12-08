import { useEffect, useState } from 'react'
import { Flame } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ROAST_OPTIONS } from '@/constants/roast'
import type { RoastLevel } from '@/types'
import { getReaderFontSize } from '@/utils/readerFontSize'

interface ReviewModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialReview: string | null
  storyId: string
  userId: string
  roastLevel?: RoastLevel | null
  onSave: (review: string) => void
  isPending: boolean
}

export const ReviewModal = ({
  open,
  onOpenChange,
  initialReview,
  storyId,
  userId,
  roastLevel,
  onSave,
  isPending,
}: ReviewModalProps) => {
  const [review, setReview] = useState('')
  const draftKey = `review_draft_${userId}_${storyId}`

  // Находим опцию прожарки по уровню
  const roastOption = ROAST_OPTIONS.find((opt) => opt.level === roastLevel)

  // 1. Загружаем черновик или сохраненную рецензию при открытии
  useEffect(() => {
    if (open) {
      const draft = localStorage.getItem(draftKey)
      const timer = setTimeout(() => {
        if (draft) {
          setReview(draft)
        } else {
          setReview(initialReview ?? '')
        }
      }, 0)
      return () => clearTimeout(timer)
    }
  }, [open, initialReview, draftKey])

  useEffect(() => {
    if (open) {
      localStorage.setItem(draftKey, review)
    }
  }, [review, open, draftKey])

  const handleSave = () => {
    onSave(review)
    localStorage.removeItem(draftKey)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="text-base w-[95vw] max-w-2xl sm:max-w-4xl max-h-[90vh] overflow-y-auto p-6"
        style={{ fontSize: `${getReaderFontSize()}px` }}
      >
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">Рецензия</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          {/* Блок с уровнем прожарки */}
          {roastOption && (
            <div
              className={`flex items-center gap-2 p-2 rounded-lg border ${roastOption.bgClass} ${roastOption.borderClass} w-fit`}
            >
              <Flame className={`w-5 h-5 ${roastOption.color}`} />
              <span className="text-xs font-medium">{roastOption.description}</span>
            </div>
          )}

          {/* Поле ввода */}
          <div className="flex flex-col gap-1">
            <textarea
              placeholder="Мнение, мысли, пожелание автору?"
              value={review}
              onChange={(e) => setReview(e.target.value)}
              maxLength={1000}
              className="min-h-75 w-full rounded-lg border border-input bg-transparent p-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
            <p
              className={`text-right text-xs ${review.length > 1000 ? 'text-red-500' : 'text-muted-foreground'}`}
            >
              {review.length} / 1000
            </p>
          </div>
        </div>

        {/* Кнопка сохранения */}
        <Button onClick={handleSave} disabled={isPending} className="mt-2 h-10">
          {isPending ? 'Сохранение...' : 'Сохранить'}
        </Button>
      </DialogContent>
    </Dialog>
  )
}
