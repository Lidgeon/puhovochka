import { useState, useRef } from 'react'
import { Edit, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { type ReadStory } from '@/types'

const EMOJI_LIST = ['🥇', '🥈', '🥉', '✅', '❌', '❤️', '🔥', '✨', '🍰', '💯']

interface StoryNoteProps {
  readStory: ReadStory | null
  onEdit: (note: string) => void
  onDelete: () => void
  isPending: boolean
}

export const StoryNote = ({ readStory, onEdit, onDelete, isPending }: StoryNoteProps) => {
  const [noteText, setNoteText] = useState(readStory?.note ?? '')
  const [isEditing, setIsEditing] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const insertEmoji = (emoji: string) => {
    const textarea = textareaRef.current
    if (!textarea) return

    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const before = noteText.slice(0, start)
    const after = noteText.slice(end)
    const newText = before + emoji + after

    setNoteText(newText)

    // Восстанавливаем курсор после вставленного эмодзи
    requestAnimationFrame(() => {
      textarea.focus()
      textarea.selectionStart = textarea.selectionEnd = start + emoji.length
    })
  }

  // Режим просмотра: заметка есть и не редактируем
  if (!isEditing && readStory?.note) {
    return (
      <div className="flex flex-col gap-2">
        <h3 className="text-lg font-semibold">Общая заметка</h3>
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div className="flex items-stretch gap-3 flex-1 w-full">
            <div className="py-1">
              <p className="text-base whitespace-pre-wrap wrap-break-word">{readStory.note}</p>
            </div>
          </div>

          <div className="flex flex-col gap-2 w-full sm:hidden">
            <Button
              variant="outline"
              onClick={() => {
                setNoteText(readStory.note ?? '')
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
                setNoteText(readStory.note ?? '')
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

  // Режим редактирования
  return (
    <div className="flex flex-col gap-2 w-full">
      <h3 className="text-lg font-semibold">Общая заметка</h3>
      <textarea
        ref={textareaRef}
        className={`min-h-20 w-full rounded-lg border-2 p-2.5 text-base outline-none`}
        placeholder="Для свободного использования. Эту заметку видите только вы"
        value={noteText}
        onChange={(event) => setNoteText(event.target.value)}
        maxLength={400}
      />

      {/* Панель эмодзи + счётчик */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-wrap">
          {EMOJI_LIST.map((emoji) => (
            <button
              key={emoji}
              type="button"
              onClick={() => insertEmoji(emoji)}
              className="cursor-pointer text-lg hover:scale-125 transition-transform px-1 py-0.5 rounded hover:bg-primary/10"
              title={`Вставить ${emoji}`}
            >
              {emoji}
            </button>
          ))}
        </div>

        <span
          className={`shrink-0 text-xs ${noteText.length > 400 ? 'text-red-500' : 'text-muted-foreground'}`}
        >
          {noteText.length} / 400
        </span>
      </div>

      <div className="flex justify-end gap-2">
        {readStory?.note && (
          <Button variant="outline" onClick={() => setIsEditing(false)} className="bg-card">
            Отмена
          </Button>
        )}
        <Button
          onClick={() => {
            onEdit(noteText)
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
