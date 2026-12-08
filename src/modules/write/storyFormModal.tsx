import { useEffect, useState } from 'react'
import { Flame } from 'lucide-react'

import { ROAST_OPTIONS } from '@/constants/roast'
import type { RoastLevel } from '@/types'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { supabase } from '@/api/supabaseClient'
import { getReaderFontSize } from '@/utils/readerFontSize'

interface StoryFormModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  story: {
    id: string
    title: string | null
    content: string | null
    description?: string | null
    roast_level?: RoastLevel | null
  } | null
  userId: string
  currentTheme: string | null
  contestId?: string | null
  onSuccess: () => void
}

export const StoryFormModal = ({
  open,
  onOpenChange,
  story,
  userId,
  currentTheme,
  contestId,
  onSuccess,
}: StoryFormModalProps) => {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [content, setContent] = useState('')
  const [roastLevel, setRoastLevel] = useState<RoastLevel>(1)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [titleError, setTitleError] = useState<string | null>(null)
  const [descriptionError, setDescriptionError] = useState<string | null>(null)
  const [contentError, setContentError] = useState<string | null>(null)

  const draftKey = story
    ? `story_draft_${userId}_${contestId}_${story.id}`
    : `story_draft_${userId}_${contestId}_new`

  useEffect(() => {
    if (open) {
      if (!story) {
        const draft = localStorage.getItem(draftKey)
        if (draft) {
          try {
            const parsed = JSON.parse(draft) as {
              title: string
              content: string
              description?: string
              roastLevel?: RoastLevel
            }
            const timer = setTimeout(() => {
              setTitle(parsed.title ?? '')
              setDescription(parsed.description ?? '')
              setContent(parsed.content ?? '')
              setRoastLevel(parsed.roastLevel ?? 1)
            }, 0)
            return () => clearTimeout(timer)
          } catch {
            // ignore
          }
        }
      }

      const timer = setTimeout(() => {
        setTitle(story?.title ?? '')
        setDescription(story?.description ?? '')
        setContent(story?.content ?? '')
        setRoastLevel(story?.roast_level ?? 1)
      }, 0)
      return () => clearTimeout(timer)
    }
  }, [open, story, draftKey])

  useEffect(() => {
    if (open) {
      localStorage.setItem(draftKey, JSON.stringify({ title, description, content, roastLevel }))
    }
  }, [title, description, content, roastLevel, open, draftKey])

  const handleSave = async () => {
    let valid = true

    if (!title.trim() || title.length > 40) {
      setTitleError('Введите название (до 40 знаков)')
      valid = false
    } else {
      setTitleError(null)
    }

    if (description.length > 400) {
      setDescriptionError('Описание не должно превышать 400 знаков')
      valid = false
    } else {
      setDescriptionError(null)
    }

    if (content.length < 1000 || content.length > 10000) {
      setContentError('Текст должен быть от 1000 до 10000 знаков')
      valid = false
    } else {
      setContentError(null)
    }

    if (!valid) return

    setSaving(true)

    try {
      const storyData = {
        title: title.trim(),
        description: description.trim() || null,
        content: content.trim(),
        roast_level: roastLevel,
        theme: currentTheme,
        user_id: userId,
        contest_id: contestId || null,
      }

      if (story) {
        const { error } = await supabase.from('stories').update(storyData).eq('id', story.id)
        if (error) throw error
      } else {
        const { error } = await supabase.from('stories').insert(storyData)
        if (error) throw error
      }

      onSuccess()
      localStorage.removeItem(draftKey)
      setTitle('')
      setDescription('')
      setContent('')
      setRoastLevel(1)
    } catch (error) {
      console.error('Ошибка при сохранении:', error)
      setToast('Ошибка при сохранении текста')
      setTimeout(() => setToast(null), 3000)
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          className="w-[95vw] max-w-2xl sm:max-w-4xl max-h-[90vh] overflow-y-auto p-6"
          style={{ fontSize: `${getReaderFontSize()}px` }}
        >
          <DialogHeader>
            <DialogTitle className="text-xl font-bold">
              {story ? 'Редактировать рассказ' : 'Новый рассказ'}
            </DialogTitle>
          </DialogHeader>

          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium">Название</label>
              <Input
                placeholder="Только не в честь темы..."
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={40}
              />
              {titleError && <p className="text-sm text-destructive">{titleError}</p>}
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium">Описание</label>
              <textarea
                className={`min-h-40 w-full rounded-lg border border-input bg-transparent p-2.5 text-baseoutline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 ${
                  descriptionError ? 'border-destructive' : ''
                }`}
                placeholder="Краткое описание рассказа"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={400}
              />
              {descriptionError && <p className="text-sm text-destructive">{descriptionError}</p>}
              <p className="text-right text-xs text-muted-foreground">{description.length} / 400</p>
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium">Основной текст</label>
              <textarea
                className={`min-h-100 w-full rounded-lg border border-input bg-transparent p-2.5 text-base outline-none resize-y focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 ${
                  contentError ? 'border-destructive' : ''
                }`}
                placeholder="Опять работать..."
                value={content}
                onChange={(event) => {
                  setContent(event.target.value)
                  if (contentError) setContentError(null)
                }}
              />
              {contentError && <p className="text-sm text-destructive">{contentError}</p>}
              <p
                className={`text-right text-xs ${content.length < 1000 || content.length > 10000 ? 'text-red-500' : 'text-muted-foreground'}`}
              >
                {content.length} / 10000
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <div className="mb-2">
                <h3 className="text-lg font-semibold">Степень прожарки</h3>
                <p className="text-sm text-muted-foreground">
                  Глубина и проникновенность рецензий в адрес вашего текста
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {ROAST_OPTIONS.map((option) => {
                  const isSelected = roastLevel === option.level
                  return (
                    <button
                      key={option.level}
                      type="button"
                      onClick={() => setRoastLevel(option.level)}
                      className={`flex flex-col items-center gap-2 rounded-lg border-2 p-3 transition-colors cursor-pointer ${
                        isSelected
                          ? `${option.borderClass} ${option.bgClass}`
                          : 'border-border hover:bg-primary/10'
                      }`}
                    >
                      <Flame className={`w-8 h-8 ${option.color}`} />
                      <span className="text-sm font-medium">{option.title}</span>
                    </button>
                  )
                })}
              </div>

              <p className="text-sm text-muted-foreground mt-1">
                {ROAST_OPTIONS.find((o) => o.level === roastLevel)?.description}
              </p>
            </div>

            <Button
              onClick={handleSave}
              disabled={
                saving ||
                !title.trim() ||
                title.length > 40 ||
                description.length > 400 ||
                content.length < 1000 ||
                content.length > 10000
              }
              className="h-10"
            >
              {saving ? 'Сохранение...' : 'Сохранить'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {toast && (
        <div className="fixed bottom-4 right-4 z-50 rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground shadow-lg">
          {toast}
        </div>
      )}
    </>
  )
}
