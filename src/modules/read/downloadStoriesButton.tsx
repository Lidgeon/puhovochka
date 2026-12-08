import { useState, useRef, useEffect } from 'react'
import { Download } from 'lucide-react'
import JSZip from 'jszip'
import { saveAs } from 'file-saver'
import { Button } from '@/components/ui/button'
import { pluralize } from '@/utils/pluralize'

interface StoryForDownload {
  id: string
  title: string | null
  content?: string | null
  description?: string | null
}

interface DownloadStoriesButtonProps {
  stories: StoryForDownload[]
  contestTheme?: string | null
  disabled?: boolean
}

type Format = 'txt' | 'json' | 'md'

export const DownloadStoriesButton = ({
  stories,
  contestTheme,
  disabled,
}: DownloadStoriesButtonProps) => {
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  // Закрытие меню при клике вне
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    if (isOpen) document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [isOpen])

  if (stories.length === 0) return null

  const generateTxt = (story: StoryForDownload): string => {
    const lines: string[] = []
    lines.push(story.title ?? 'Без названия')
    lines.push('='.repeat(40))
    if (story.description) {
      lines.push('')
      lines.push(story.description)
      lines.push('-'.repeat(40))
    }
    lines.push('')
    lines.push(story.content ?? '')
    return lines.join('\n')
  }

  const generateMd = (story: StoryForDownload): string => {
    const lines: string[] = []
    lines.push(`# ${story.title ?? 'Без названия'}`)
    lines.push('')
    if (story.description) {
      lines.push(`> ${story.description}`)
      lines.push('')
    }
    lines.push(story.content ?? '')
    return lines.join('\n')
  }

  const sanitizeFilename = (name: string): string =>
    name.replace(/[<>:"/\\|?*]/g, '_').trim() || 'Без названия'

  const handleDownload = async (format: Format) => {
    if (format === 'json') {
      const data = stories.map((s) => ({
        title: s.title,
        description: s.description,
        content: s.content,
      }))
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json;charset=utf-8',
      })
      saveAs(blob, 'рассказы.json')
      setIsOpen(false)
      return
    }

    // TXT и MD — в ZIP-архиве
    const zip = new JSZip()

    stories.forEach((story, index) => {
      const filename = `${String(index + 1).padStart(2, '0')}_${sanitizeFilename(
        story.title ?? 'Без названия'
      )}.${format}`

      const content = format === 'txt' ? generateTxt(story) : generateMd(story)
      zip.file(filename, content)
    })

    // Оглавление
    const toc = stories
      .map((s, i) => `${String(i + 1).padStart(2, '0')}. ${s.title ?? 'Без названия'}`)
      .join('\n')
    zip.file(`00_оглавление.${format}`, `Список рассказов (${stories.length}):\n\n${toc}`)

    const themeSuffix = contestTheme ? `_${sanitizeFilename(contestTheme)}` : 'не определена'
    const archiveName = `Рассказы по темe ${themeSuffix} (${stories.length} ${pluralize(stories.length, 'текст', 'текста', 'текстов')}).zip`

    const blob = await zip.generateAsync({ type: 'blob' })
    saveAs(blob, archiveName)
    setIsOpen(false)
  }

  const formats: { value: Format; label: string; description: string }[] = [
    { value: 'txt', label: 'TXT', description: 'Отдельные файлы в ZIP' },
    { value: 'md', label: 'Markdown', description: 'Отдельные файлы в ZIP' },
    { value: 'json', label: 'JSON', description: 'Один файл со всеми текстами' },
  ]

  return (
    <div className="relative" ref={menuRef}>
      <Button
        variant="outline"
        size="icon"
        onClick={() => setIsOpen(!isOpen)}
        disabled={disabled}
        title="Скачать все тексты"
      >
        <Download className="w-4 h-4" />
      </Button>

      {isOpen && (
        <div className="absolute top-full mt-1 right-0 z-50 w-56 rounded-lg border border-border bg-background shadow-lg py-1">
          {formats.map((format) => (
            <button
              key={format.value}
              type="button"
              onClick={() => handleDownload(format.value)}
              className="w-full text-left px-3 py-2 text-base hover:bg-primary/10 cursor-pointer transition-colors flex flex-col"
            >
              <span className="font-medium">{format.label}</span>
              <span className="text-sm text-muted-foreground">{format.description}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
