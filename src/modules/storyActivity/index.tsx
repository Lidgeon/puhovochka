import { useState } from 'react'
import { ChevronDown, ChevronUp, Plus, Edit, Trash2, Check, FileText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { StoryNote } from './storyNote'
import { StoryThemeRating } from './storyThemeRating'
import { ReviewModal } from './reviewModal'
import { StoryGuessing } from './storyGuessing'
import { type ReadStory } from '@/types'
import type { RoastLevel } from '@/types'

interface StoryActivityProps {
  readStory: ReadStory
  onToggleNominate: (value: boolean) => void
  onSaveNote: (note: string) => void
  onDeleteNote: () => void
  onSaveThemeRating: (note: string, rating: string | null) => void
  onSaveReview: (review: string) => void
  isNotePending: boolean
  isRatingPending: boolean
  isReviewPending: boolean
  roastLevel: RoastLevel | null
  contestId: string
  isSubmitted?: boolean
  isGuessing?: boolean // <-- ДОБАВИТЬ
}

export const StoryActivity = ({
  readStory,
  roastLevel,
  onToggleNominate,
  onSaveNote,
  onDeleteNote,
  onSaveThemeRating,
  onSaveReview,
  isNotePending,
  isRatingPending,
  isReviewPending,
  contestId,
  isSubmitted,
}: StoryActivityProps) => {
  const [isVoteOpen, setIsVoteOpen] = useState(false)
  const [isReviewOpen, setIsReviewOpen] = useState(false)
  const [isGuessOpen, setIsGuessOpen] = useState(false)
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false)

  return (
    <div className="flex flex-col gap-4">
      {/* --- АККОРДЕОН ГОЛОСОВАНИЕ --- */}

      {isSubmitted ? (
        <Button
          disabled
          variant="outline"
          className="w-full sm:w-auto text-sm text-green-500 border-green-200"
        >
          <Check className="w-4 h-4 mr-2" />
          Вы уже проголосовали
        </Button>
      ) : readStory.is_nominated ? (
        <Button
          variant="outline"
          onClick={() => onToggleNominate(false)}
          className="w-full sm:w-auto text-sm text-white"
        >
          Удалить из списка для голосования
        </Button>
      ) : (
        <Button
          variant="default"
          onClick={() => onToggleNominate(true)}
          className=" w-full sm:w-auto text-sm"
        >
          Внести в список для голосования
        </Button>
      )}
      <div className=" rounded-xl border border-muted flex flex-col">
        <button
          type="button"
          onClick={() => setIsVoteOpen(!isVoteOpen)}
          className="flex items-center gap-2 w-full p-4 hover:bg-primary/10 transition-colors rounded-xl cursor-pointer"
        >
          {' '}
          {isVoteOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold">Голосование</h2>{' '}
          </div>
        </button>

        {isVoteOpen && (
          <div className="px-4 pb-4 flex flex-col gap-4 border-t border-muted pt-4">
            <StoryThemeRating
              key={
                readStory.story_id +
                '-theme-' +
                (readStory.theme_rating_note || readStory.theme_rating ? 'has' : 'empty')
              }
              themeRatingNote={readStory.theme_rating_note}
              themeRating={readStory.theme_rating}
              onSave={onSaveThemeRating}
              onDelete={() => onSaveThemeRating('', null)}
              isPending={isRatingPending}
            />
            <StoryNote
              key={readStory.story_id + '-note-' + (readStory.note ? 'has' : 'empty')}
              readStory={readStory}
              onEdit={onSaveNote}
              onDelete={onDeleteNote}
              isPending={isNotePending}
            />
          </div>
        )}
      </div>

      {/* --- АККОРДЕОН РЕЦЕНЗИЯ --- */}
      <div className="rounded-xl border border-muted flex flex-col">
        <button
          type="button"
          onClick={() => setIsReviewOpen(!isReviewOpen)}
          className="flex items-center gap-2 w-full p-4 hover:bg-primary/10 transition-colors rounded-xl cursor-pointer"
        >
          {' '}
          {isReviewOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold m-0">Рецензия</h2>
            {readStory.review && <FileText className="w-5 h-5 text-green-600" />}
          </div>
        </button>

        {isReviewOpen && (
          <div className="px-4 pb-4 flex flex-col gap-4 border-t border-muted pt-4">
            {readStory.review ? (
              <div className="flex items-start justify-between gap-4">
                <p className="text-base whitespace-pre-wrap wrap-break-word">{readStory.review}</p>
                <div className="flex gap-2 shrink-0">
                  <Button variant="outline" size="icon" onClick={() => setIsReviewModalOpen(true)}>
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="destructive"
                    size="icon"
                    onClick={() => onSaveReview('')}
                    disabled={isReviewPending}
                  >
                    <Trash2 className="w-4 h-4 text-white" />
                  </Button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setIsReviewModalOpen(true)}
                className="w-full min-h-30 border-2 border-dashed border-muted-foreground/30 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:bg-primary/10 transition-colors py-6"
              >
                <Plus className="w-10 h-10 text-muted-foreground mb-2" />
                <span className="text-base text-muted-foreground font-medium">
                  Добавить рецензию
                </span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* --- АККОРДЕОН УГАДАЙКА --- */}
      <div className="rounded-xl border border-muted flex flex-col">
        <button
          type="button"
          onClick={() => setIsGuessOpen(!isGuessOpen)}
          className="flex items-center gap-2 w-full p-4 hover:bg-primary/10 transition-colors rounded-xl cursor-pointer"
        >
          {isGuessOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold m-0">Угадайка</h2>
          </div>
        </button>

        {isGuessOpen && (
          <div className="px-4 pb-4 flex flex-col gap-4 border-t border-muted pt-4">
            <StoryGuessing
              storyId={readStory.story_id}
              userId={readStory.user_id}
              contestId={contestId}
            />
          </div>
        )}
      </div>

      {/* Модалка рецензии */}
      <ReviewModal
        open={isReviewModalOpen}
        onOpenChange={setIsReviewModalOpen}
        initialReview={readStory.review ?? null}
        storyId={readStory.story_id}
        userId={readStory.user_id}
        roastLevel={roastLevel}
        onSave={onSaveReview}
        isPending={isReviewPending}
      />
    </div>
  )
}
