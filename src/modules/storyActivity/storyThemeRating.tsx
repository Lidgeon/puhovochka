import { useState } from 'react'
import { Edit, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { COLOR_OPTIONS } from '@/constants/theme'

interface StoryThemeRatingProps {
  themeRatingNote: string | null
  themeRating: string | null
  onSave: (note: string, rating: string | null) => void
  onDelete: () => void
  isPending: boolean
}

export const StoryThemeRating = ({
  themeRatingNote,
  themeRating,
  onSave,
  onDelete,
  isPending,
}: StoryThemeRatingProps) => {
  const [noteText, setNoteText] = useState(themeRatingNote ?? '')
  const [rating, setRating] = useState<string | null>(themeRating)
  const [isEditing, setIsEditing] = useState(false)

  const current = COLOR_OPTIONS.find((c) => c.value === rating)
  const borderClass = current?.border ?? 'border-input'
  const bgAccent = current?.accent ?? 'bg-transparent'

  // 1. Режим просмотра: есть заметка или оценка, не редактируем
  if (!isEditing && (themeRatingNote || themeRating)) {
    return (
      <div className="flex flex-col gap-2">
        <h3 className="text-lg font-semibold">Оценка раскрытия темы</h3>
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div className="flex items-stretch gap-3 flex-1 w-full">
            <div className={`w-1 rounded-full shrink-0 ${bgAccent}`} />
            <div className="py-1">
              {themeRatingNote && (
                <p className="text-base whitespace-pre-wrap wrap-break-word">{themeRatingNote}</p>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2 w-full sm:hidden">
            <Button
              variant="outline"
              onClick={() => {
                setNoteText(themeRatingNote ?? '')
                setRating(themeRating)
                setIsEditing(true)
              }}
              className="w-full flex gap-2 justify-center"
            >
              <Edit className="w-4 h-4" />
              Редактировать
            </Button>
            <Button
              variant="destructive"
              onClick={onDelete}
              disabled={isPending}
              className="w-full flex gap-2 justify-center text-white"
            >
              <Trash2 className="w-4 h-4 text-white" />
              Удалить
            </Button>
          </div>

          <div className="hidden sm:flex gap-2 shrink-0">
            <Button
              variant="outline"
              size="icon"
              onClick={() => {
                setNoteText(themeRatingNote ?? '')
                setRating(themeRating)
                setIsEditing(true)
              }}
            >
              <Edit className="w-4 h-4" />
            </Button>
            <Button variant="destructive" size="icon" onClick={onDelete} disabled={isPending}>
              <Trash2 className="w-4 h-4 text-white" />
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // 2. Режим редактирования (всё остальное)
  return (
    <div className="flex flex-col gap-2 w-full">
      <h3 className="text-lg font-semibold">Оценка раскрытия темы</h3>
      <textarea
        className={`min-h-20 w-full rounded-lg border-2 p-2.5 text-baseoutline-none transition-colors ${borderClass}`}
        placeholder="А была ли тема? Эту заметку видите только вы, ее видно на голосовании"
        value={noteText}
        onChange={(event) => setNoteText(event.target.value)}
        maxLength={100}
      />
      <div className="flex gap-2 items-center mb-1">
        {COLOR_OPTIONS.map((color) => (
          <button
            key={color.value}
            type="button"
            onClick={() => setRating(color.value)}
            className={`w-4 h-4 rounded-sm border-2 ${color.btn} ${
              rating === color.value ? color.active : 'border-transparent'
            }`}
          />
        ))}

        <span
          className={`ml-auto text-xs ${noteText.length > 100 ? 'text-red-500' : 'text-muted-foreground'}`}
        >
          {noteText.length} / 100
        </span>
      </div>

      <div className="flex justify-end gap-2">
        {(themeRatingNote || themeRating) && (
          <Button variant="outline" onClick={() => setIsEditing(false)} className="bg-card">
            Отмена
          </Button>
        )}
        <Button
          onClick={() => {
            onSave(noteText, rating)
            setIsEditing(false)
          }}
          disabled={isPending}
        >
          {isPending ? 'Сохранение...' : 'Сохранить'}
        </Button>
      </div>
    </div>
  )
}
