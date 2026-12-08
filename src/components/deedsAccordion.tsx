import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { supabase } from '@/api/supabaseClient'
import { pluralize } from '@/utils/pluralize'

interface MyDeedsAccordionProps {
  userId: string
  contestId: string | undefined
  showResults: boolean // <-- Добавили ID текущего конкурса
}

interface DeedVote {
  storyTitle: string
  score: number
  tags: string[] | null
}

interface DeedReview {
  storyTitle: string
  review: string | null
}

interface DeedGuess {
  storyTitle: string
  guessedName: string
  isCorrect: boolean
  realAuthorName: string
}

export const MyDeedsAccordion = ({ userId, contestId, showResults }: MyDeedsAccordionProps) => {
  const [isOpen, setIsOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<'votes' | 'reviews' | 'guesses'>('votes')

  const { data: deeds, isLoading } = useQuery({
    queryKey: ['my_deeds', userId, contestId],
    enabled: !!userId && !!contestId, // <-- Запрос идёт только если есть ID конкурса
    queryFn: async () => {
      // 1. Сначала узнаём ID всех рассказов в ТЕКУЩЕМ конкурсе
      const { data: contestStories } = await supabase
        .from('stories')
        .select('id, title, user_id')
        .eq('contest_id', contestId!)

      const contestStoryIds = (contestStories || []).map((s) => s.id)
      const storiesMap = Object.fromEntries(
        (contestStories || []).map((s) => [s.id, { title: s.title, user_id: s.user_id }])
      )

      if (contestStoryIds.length === 0) {
        return { votes: [], reviews: [], guesses: [] }
      }

      // 2. Голоса (только по рассказам этого конкурса)
      const { data: votesData } = await supabase
        .from('votes')
        .select('story_id, score, tags')
        .eq('voter_id', userId)
        .in('story_id', contestStoryIds)

      // 3. Рецензии (только по рассказам этого конкурса)
      const { data: reviewsData } = await supabase
        .from('read_stories')
        .select('story_id, review')
        .eq('user_id', userId)
        .in('story_id', contestStoryIds)
        .not('review', 'is', null)
        .neq('review', '')

      // 4. Угадайка (только по рассказам этого конкурса)
      // 4. Угадайка (только по рассказам этого конкурса)
      const { data: guessesData } = await supabase
        .from('guesses')
        .select('story_id, target_profile_id')
        .eq('guesser_id', userId)
        .in('story_id', contestStoryIds)

      // ✅ Собираем ID и предполагаемых авторов, И настоящих авторов рассказов
      const guessedIds = (guessesData || []).map((g) => g.target_profile_id)
      const realAuthorIds = (guessesData || [])
        .map((g) => storiesMap[g.story_id]?.user_id)
        .filter((id): id is string => !!id)

      // Объединяем и убираем дубликаты — один запрос на всех
      const allAuthorIds = [...new Set([...guessedIds, ...realAuthorIds])]

      let profilesMap: Record<string, string> = {}
      if (allAuthorIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, vk_guess_name')
          .in('id', allAuthorIds)
        profilesMap = Object.fromEntries(
          (profiles || []).map((p) => [p.id, p.vk_guess_name || 'Неизвестный автор'])
        )
      }

      const votes: DeedVote[] = (votesData || []).map((v) => ({
        storyTitle: storiesMap[v.story_id]?.title || 'Неизвестный текст',
        score: v.score || 0,
        tags: v.tags || [],
      }))

      const reviews: DeedReview[] = (reviewsData || []).map((r) => ({
        storyTitle: storiesMap[r.story_id]?.title || 'Неизвестный текст',
        review: r.review,
      }))

      const guesses: DeedGuess[] = (guessesData || []).map((g) => {
        const story = storiesMap[g.story_id]
        return {
          storyTitle: story?.title || 'Неизвестный текст',
          guessedName: profilesMap[g.target_profile_id] || 'Неизвестный автор',
          isCorrect: g.target_profile_id === story?.user_id,
          realAuthorName: story?.user_id
            ? profilesMap[story.user_id] || 'Неизвестный автор'
            : 'Неизвестный автор',
        }
      })

      return { votes, reviews, guesses }
    },
  })

  if (isLoading) {
    return (
      <div className="bg-muted/50 rounded-xl border border-muted p-4 text-sm text-muted-foreground animate-pulse">
        Загрузка деяний...
      </div>
    )
  }

  if (!deeds) return null

  const hasAnyDeeds = deeds.votes.length > 0 || deeds.reviews.length > 0 || deeds.guesses.length > 0

  return (
    <div className="rounded-xl border border-muted flex flex-col">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 w-full p-4 hover:bg-primary/10 transition-colors border rounded-xl cursor-pointer"
      >
        {' '}
        {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold m-0">Мои деяния</h2>
          {!hasAnyDeeds && (
            <span className="text-xs text-muted-foreground font-normal">(ничего нет)</span>
          )}
        </div>
      </button>

      {isOpen && (
        <div className="flex flex-col p-3">
          <div className="flex border-muted pb-2">
            {(['votes', 'reviews', 'guesses'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`cursor-pointer flex-1 text-center px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                  activeTab === tab
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-primary/10 hover:text-foreground'
                }`}
              >
                {tab === 'votes' && 'Голосование'}
                {tab === 'reviews' && 'Рецензии'}
                {tab === 'guesses' && 'Угадайка'}
              </button>
            ))}
          </div>

          <div className="min-h-15">
            {activeTab === 'votes' && (
              <div className="flex flex-col gap-2">
                {deeds.votes.length === 0 ? (
                  <p className="text-sm text-muted-foreground italic py-4 text-center">
                    Голосов нет
                  </p>
                ) : (
                  deeds.votes.map((v, i) => (
                    <div
                      key={i}
                      className="flex flex-col gap-1 p-3 rounded-lg bg-card border border-muted/50"
                    >
                      <span className="font-medium text-sm">{v.storyTitle}</span>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground flex-wrap">
                        <span className="font-semibold text-foreground">
                          {v.score} {pluralize(v.score, 'балл', 'балла', 'баллов')}
                        </span>
                        {v.tags && v.tags.length > 0 && (
                          <div className="flex gap-1 flex-wrap">
                            {v.tags.map((tag, idx) => (
                              <span
                                key={idx}
                                className="px-1.5 py-0.5 bg-muted rounded text-[10px] uppercase tracking-wider font-medium"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'reviews' && (
              <div className="flex flex-col gap-2">
                {deeds.reviews.length === 0 ? (
                  <p className="text-sm text-muted-foreground italic py-4 text-center">
                    Рецензий нет
                  </p>
                ) : (
                  deeds.reviews.map((r, i) => (
                    <div
                      key={i}
                      className="flex flex-col gap-1.5 p-3 rounded-lg bg-card border border-muted/50"
                    >
                      <span className="font-medium text-sm">{r.storyTitle}</span>
                      <p className="text-xs text-muted-foreground leading-relaxed whitespace-pre-wrap">
                        {r.review}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'guesses' && (
              <div className="flex flex-col gap-2">
                {deeds.guesses.length === 0 ? (
                  <p className="text-sm text-muted-foreground italic py-4 text-center">
                    Вы не участвовали в угадайке!
                  </p>
                ) : (
                  deeds.guesses.map((g, i) => (
                    <div
                      key={i}
                      className="flex flex-col p-3 rounded-lg bg-card border border-muted/50 gap-1"
                    >
                      <span className="font-medium text-sm">{g.storyTitle}</span>

                      <div className="text-sm text-muted-foreground">
                        {showResults ? 'Предположение: ' : 'Ваш выбор: '}
                        <span
                          className={`font-semibold ${
                            showResults
                              ? g.isCorrect
                                ? 'text-green-600'
                                : 'text-red-600'
                              : 'text-foreground'
                          }`}
                        >
                          {g.guessedName}
                        </span>
                        {showResults && !g.isCorrect && (
                          <span>
                            {' '}
                            (автор{' '}
                            <span className="text-foreground font-medium">{g.realAuthorName}</span>)
                          </span>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
