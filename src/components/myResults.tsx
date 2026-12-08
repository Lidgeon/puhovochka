import { useMemo, memo, Fragment } from 'react'
import { useNavigate } from 'react-router-dom'
import { Trophy } from 'lucide-react'

import { StoryCard } from '@/components/storyCard'
import { MyDeedsAccordion } from '@/components/deedsAccordion'
import { pluralize } from '@/utils/pluralize'

import type { StoryListItem } from '@/types/story'

export interface StoryWithStats {
  story: StoryListItem
  theme: string | null
  showResults: boolean
  myCorrectGuesses: number
  myTotalGuesses: number
  myGuessPercent: number
  correctGuesses: number
  totalGuesses: number
  percent: number
  userPlace: number | null
  totalGuessers: number
  reviewsCount: number
  reviewsChars: number
}

// 👇 Выносим тип для модалки, чтобы не дублировать его в страницах
export interface StoryResultModalData {
  story: StoryListItem
  theme: string | null
  correctGuesses: number
  totalGuesses: number
  percent: number
  reviewsCount: number
  roastLevel: number
}

interface MyResultsProps {
  storiesArray: StoryWithStats[]
  isStoriesLoading: boolean
  myReviewsCount: number | undefined
  myReviewsChars: number | undefined
  userId: string
  onShowResults: (data: StoryResultModalData) => void
}

const StoryResultsButton = memo(function StoryResultsButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title="Результаты"
      // Убрали rounded-r-xl. Теперь у кнопки вообще нет своих скруглений.
      className="cursor-pointer w-16 hover:bg-primary/10 transition-colors flex items-center justify-center h-full"
    >
      <Trophy className="w-8 h-8 text-yellow-500" />
    </button>
  )
})

export const MyResults = ({
  storiesArray,
  isStoriesLoading,
  myReviewsCount,
  myReviewsChars,
  userId,
  onShowResults,
}: MyResultsProps) => {
  const navigate = useNavigate()

  const groupedByContest = useMemo(
    () =>
      storiesArray.reduce(
        (acc, item) => {
          const contestId = item.story.contest_id || 'no-contest'
          ;(acc[contestId] ??= []).push(item)
          return acc
        },
        {} as Record<string, StoryWithStats[]>
      ),
    [storiesArray]
  )

  if (isStoriesLoading) {
    return <p className="text-sm text-muted-foreground">Загрузка...</p>
  }

  if (storiesArray.length === 0) {
    return (
      <p className="text-sm text-muted-foreground p-4 border rounded-lg bg-muted/20">
        Пока что ничего нет...
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {Object.entries(groupedByContest).map(([contestId, items], groupIndex) => {
        const first = items[0]
        return (
          <Fragment key={contestId}>
            {/* Линия между конкурсами */}
            {groupIndex > 0 && <div className="h-px w-full bg-border my-4" />}

            <div className="flex flex-col gap-3">
              {first.story.contest_id && (
                <div className="rounded-lg bg-muted/10 pl-3 flex flex-col">
                  <div>
                    <span className="text-muted-foreground">Тема игры: </span>
                    <span className="font-medium">{first.theme || 'Без темы'}</span>
                  </div>

                  {first.showResults ? (
                    <>
                      <div>
                        <span className="text-muted-foreground">Угаданные авторы: </span>
                        <span className="font-medium">
                          {first.myCorrectGuesses}/{first.myTotalGuesses} ({first.myGuessPercent}%)
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Место среди гадающих: </span>
                        <span className="font-medium">{first.userPlace ?? '—'}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Написанные рецензии: </span>
                        <span className="font-medium">
                          {(myReviewsCount ?? 0) > 0 ? (
                            <>
                              {myReviewsCount}{' '}
                              {pluralize(myReviewsCount ?? 0, 'рецензия', 'рецензии', 'рецензий')}
                              {' на '}
                              {myReviewsChars ?? 0}{' '}
                              {pluralize(myReviewsChars ?? 0, 'знак', 'знака', 'знаков')}
                            </>
                          ) : (
                            <>у меня лапки...</>
                          )}
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="text-muted-foreground">
                      Результаты появятся после завершения конкурса
                    </div>
                  )}
                </div>
              )}

              {userId && first.story.contest_id && (
                <MyDeedsAccordion
                  userId={userId}
                  contestId={first.story.contest_id}
                  showResults={first.showResults}
                />
              )}

              <div className="flex flex-col">
                {items.map(
                  (
                    {
                      story,
                      showResults,
                      correctGuesses,
                      totalGuesses,
                      percent,
                      theme: storyTheme,
                    },
                    index
                  ) => (
                    <Fragment key={story.id}>
                      {/* Используем bg-muted-foreground/30, чтобы она точно была видна на любом фоне */}
                      {index > 0 && <div className="h-px w-full bg-muted-foreground/30 my-6" />}

                      <StoryCard
                        title={story.title}
                        description={story.description}
                        charCount={story.content_length ?? 0}
                        onClick={() => navigate(`/read/${story.id}`)}
                        sideActions={
                          showResults ? (
                            <StoryResultsButton
                              onClick={() =>
                                onShowResults({
                                  story,
                                  theme: storyTheme,
                                  correctGuesses,
                                  totalGuesses,
                                  percent,
                                  reviewsCount: myReviewsCount ?? 0,
                                  roastLevel: story.roast_level ?? 0,
                                })
                              }
                            />
                          ) : undefined
                        }
                      />
                    </Fragment>
                  )
                )}
              </div>
            </div>
          </Fragment>
        )
      })}
    </div>
  )
}
