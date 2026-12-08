import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { type Profile, type Story } from '@/types'
import type { Guess, GuessMarker } from '@/types/vote'

interface GuessTableModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  stories: Story[]
  participants: Profile[]
  guesses: Guess[]
  markers: GuessMarker[]
}

export const GuessTableModal = ({
  open,
  onOpenChange,
  stories,
  participants,
  guesses,
  markers,
}: GuessTableModalProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[95vw] max-w-[95vw] sm:max-w-[90vw] max-h-[90vh] overflow-hidden flex flex-col p-4 md:p-6">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">Таблица догадок</DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-auto mt-4 border rounded-lg bg-card">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="sticky top-0 bg-muted/90 backdrop-blur-md z-10">
              <tr>
                <th className="sticky left-0 bg-muted/90 backdrop-blur-md p-2 border-b border-r border-border min-w-37.5 z-20">
                  Текст \ Автор
                </th>
                {participants.map((p) => (
                  <th
                    key={p.id}
                    className="p-2 border-b border-border text-center min-w-25 font-medium whitespace-nowrap"
                  >
                    {p.vk_guess_name || p.display_name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {stories.map((story) => (
                <tr key={story.id} className="hover:bg-muted/30 transition-colors">
                  <td className="sticky left-0 bg-card p-2 border-b border-r border-border font-medium z-10 max-w-50 truncate">
                    {story.title || 'Без названия'}
                  </td>
                  {participants.map((p) => {
                    // Ищем окончательный выбор
                    const guess = guesses.find(
                      (g) => g.story_id === story.id && g.target_profile_id === p.id
                    )
                    // Ищем визуальный маркер
                    const marker = markers.find(
                      (m) => m.story_id === story.id && m.target_profile_id === p.id
                    )

                    // Определяем, что выводить в ячейке
                    let content = null
                    if (marker) {
                      content = (
                        <span className="inline-flex items-center justify-center px-2 py-1 rounded bg-primary/10 text-primary font-bold text-xs">
                          {marker.confidence === 'question'
                            ? '?'
                            : marker.confidence === 'possible'
                              ? '+-'
                              : '100%'}
                        </span>
                      )
                    } else if (guess) {
                      // Если есть выбор, но нет маркера, значит был выбран в селекте (по умолчанию 100%)
                      content = (
                        <span className="inline-flex items-center justify-center px-2 py-1 rounded bg-primary/10 text-primary font-bold text-xs">
                          100%
                        </span>
                      )
                    }

                    return (
                      <td key={p.id} className="p-2 border-b border-border text-center">
                        {content}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DialogContent>
    </Dialog>
  )
}
