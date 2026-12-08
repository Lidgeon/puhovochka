import { useQuery } from '@tanstack/react-query'
import { BarChart3 } from 'lucide-react'
import { supabase } from '@/api/supabaseClient'
import { pluralize } from '@/utils/pluralize'

interface VotingDynamicsProps {
  activeContestId: string
}

export const VotingDynamics = ({ activeContestId }: VotingDynamicsProps) => {
  // 1. Загружаем голоса
  const { data: allVotes } = useQuery({
    queryKey: ['admin-votes', activeContestId],
    enabled: !!activeContestId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('votes')
        .select('voter_id, story_id, score, updated_at')
        .eq('contest_id', activeContestId)
      if (error) throw error
      return data || []
    },
  })

  // 2. Загружаем участников для счетчика
  const { data: participantsCount } = useQuery({
    queryKey: ['admin-participants-count', activeContestId],
    enabled: !!activeContestId,
    queryFn: async () => {
      const { count, error } = await supabase
        .from('contest_participants')
        .select('*', { count: 'exact', head: true })
        .eq('contest_id', activeContestId)
      if (error) throw error
      return count || 0
    },
  })

  // 3. Загружаем рассказы
  const { data: stories } = useQuery({
    queryKey: ['admin-stories-chart', activeContestId],
    enabled: !!activeContestId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('stories')
        .select('id, title')
        .eq('contest_id', activeContestId)
      if (error) throw error
      return data || []
    },
  })

  // --- РАСЧЕТЫ ---
  // Считаем всех, кто оставил хоть какие-то записи в голосах
  const activeVoters = new Set(allVotes?.map((v) => v.voter_id)).size
  const nonVoters = Math.max(0, (participantsCount || 0) - activeVoters)

  // Группируем голоса по датам
  const votesByDate: Record<string, { storyId: string; score: number }[]> = {}
  allVotes?.forEach((v) => {
    if (!v.updated_at) return
    const date = new Date(v.updated_at).toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
    })
    if (!votesByDate[date]) votesByDate[date] = []
    // Добавляем только если есть баллы, чтобы не портить график нулями
    if (v.score && v.score > 0) {
      votesByDate[date].push({ storyId: v.story_id, score: v.score })
    } else {
      // Если 0 баллов, просто создаем пустой день, чтобы он был в массиве
      votesByDate[date].push({ storyId: v.story_id, score: 0 })
    }
  })

  const sortedDates = Object.keys(votesByDate).sort((a, b) => {
    const [dayA, monthA] = a.split('.').map(Number)
    const [dayB, monthB] = b.split('.').map(Number)
    return monthA !== monthB ? monthA - monthB : dayA - dayB
  })

  // Считаем кумулятивную сумму
  // Считаем кумулятивную сумму
  const chartStories = (stories || [])
    .map((story, index) => {
      let cumulative = 0
      const dataPoints = sortedDates.map((date) => {
        const dayVotes = votesByDate[date] || []
        const dayScore = dayVotes
          .filter((v) => v.storyId === story.id)
          .reduce((sum, v) => sum + v.score, 0)
        cumulative += dayScore
        return cumulative
      })

      // Генерация уникального цвета через золотое сечение
      const hue = (index * 137.5) % 360
      // Делаем цвет насыщенным, но не слишком ярким (чтобы не резало глаз)
      const color = `hsl(${hue}, 75%, 45%)`

      return {
        id: story.id,
        title: story.title || 'Без названия',
        color: color, // Используем сгенерированный цвет
        dataPoints,
        totalScore: cumulative,
      }
    })
    .sort((a, b) => b.totalScore - a.totalScore)

  // Максимальный балл для масштабирования
  const maxCumulativeScore = Math.max(...chartStories.flatMap((s) => s.dataPoints), 1)
  const storiesWithNoVotes = chartStories.filter((s) => s.totalScore === 0).length

  const renderChart = () => {
    if (sortedDates.length === 0) {
      return <p className="text-sm text-muted-foreground py-4">Голосов пока нет.</p>
    }

    const width = 800
    const height = 300
    const padding = 40

    // Если день всего один, дублируем его, чтобы отрисовалась линия
    const isSingleDay = sortedDates.length === 1
    const displayDates = isSingleDay ? [sortedDates[0], sortedDates[0]] : sortedDates

    return (
      <div className="w-full overflow-x-auto bg-card rounded-xl border p-4">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-150 h-auto">
          {/* Сетка по Y */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
            const y = height - padding - ratio * (height - padding * 2)
            return (
              <g key={i}>
                <line
                  x1={padding}
                  y1={y}
                  x2={width - padding}
                  y2={y}
                  stroke="#e5e7eb"
                  strokeDasharray="4"
                />
                <text x={padding - 10} y={y + 4} textAnchor="end" fontSize="12" fill="#6b7280">
                  {Math.round(ratio * maxCumulativeScore)}
                </text>
              </g>
            )
          })}

          {/* Линии графиков */}
          {chartStories.map((story) => {
            const displayPoints = isSingleDay
              ? [story.dataPoints[0], story.dataPoints[0]]
              : story.dataPoints

            const points = displayPoints
              .map((score, i) => {
                const x =
                  padding + (i / Math.max(displayDates.length - 1, 1)) * (width - padding * 2)
                const y = height - padding - (score / maxCumulativeScore) * (height - padding * 2)
                return `${x},${y}`
              })
              .join(' ')

            return (
              <g key={story.id}>
                <polyline
                  points={points}
                  fill="none"
                  stroke={story.color}
                  strokeWidth="3"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                {displayPoints.map((score, i) => {
                  const x =
                    padding + (i / Math.max(displayDates.length - 1, 1)) * (width - padding * 2)
                  const y = height - padding - (score / maxCumulativeScore) * (height - padding * 2)
                  return <circle key={i} cx={x} cy={y} r="4" fill={story.color} />
                })}
              </g>
            )
          })}

          {/* Подписи по X (даты) */}
          {displayDates.map((date, i) => {
            if (isSingleDay && i === 1) return null // Скрываем дубликат даты

            const x = padding + (i / Math.max(displayDates.length - 1, 1)) * (width - padding * 2)
            return (
              <text
                key={date}
                x={x}
                y={height - 10}
                textAnchor="middle"
                fontSize="12"
                fill="#6b7280"
              >
                {date}
              </text>
            )
          })}
        </svg>
      </div>
    )
  }

  return (
    <div>
      <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
        <BarChart3 className="w-6 h-6" /> Динамика голосования
      </h2>
      <p className="text-sm text-muted-foreground mb-4">Накопительная сумма баллов по дням.</p>

      <div className="flex gap-6 mb-6">
        <div className="px-4 py-2 rounded-lg border flex flex-col">
          <span className="text-xs text-muted-foreground">Проголосовало</span>
          <span className="text-xl font-bold">{activeVoters} чел.</span>
        </div>
        <div className="px-4 py-2 rounded-lg border flex flex-col">
          <span className="text-xs text-muted-foreground">Еще не голосовали</span>
          <span className="text-xl font-bold text-red-500">{nonVoters} чел.</span>
        </div>
        {storiesWithNoVotes > 0 && (
          <div className="px-4 py-2 rounded-lg border flex flex-col">
            <span className="text-xs text-muted-foreground">Без голосов</span>
            <span className="text-xl font-bold text-yellow-500">
              {storiesWithNoVotes} {pluralize(storiesWithNoVotes, 'текст', 'текста', 'текстов')}
            </span>
          </div>
        )}
      </div>

      <div className="mb-6">{renderChart()}</div>

      {/* Легенда */}
      <div className="flex flex-wrap gap-4">
        {chartStories.map((story) => (
          <div key={story.id} className="flex items-center gap-2">
            <span
              className="w-3 h-3 rounded-full shrink-0"
              style={{ backgroundColor: story.color }}
            />
            <span className="text-sm font-medium">
              {story.title} ({story.totalScore} баллов)
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
