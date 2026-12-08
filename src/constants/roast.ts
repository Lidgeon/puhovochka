import type { RoastLevel } from '@/types'

export const ROAST_OPTIONS: {
  level: RoastLevel
  color: string
  bgClass: string
  borderClass: string
  title: string
  description: string
}[] = [
  {
    level: 0,
    color: 'text-green-600',
    bgClass: ' dark:bg-green-950/30',
    borderClass: 'border-green-300 dark:border-green-800',
    title: 'Лёгкая',
    description:
      'Автор участвует для удовольствия, автор не писатель и не стремится. Будет рад приятному слову',
  },
  {
    level: 1,
    color: 'text-yellow-600',
    bgClass: ' dark:bg-yellow-950/30',
    borderClass: 'border-yellow-300 dark:border-yellow-800',
    title: 'Средняя',
    description:
      'Автор хочет усидеть на двух стульях: вроде и развиваться полезно, а вроде и для души... Глубокий анализ всё равно не поймёт или не готов понимать',
  },
  {
    level: 2,
    color: 'text-red-600',
    bgClass: 'dark:bg-red-950/30',
    borderClass: 'border-red-300 dark:border-red-800',
    title: 'Острая',
    description:
      'Автор хочет, чтобы его текст глубоко и проникновенно анализировали. Если вы умеете — инструмент вам в руки!!!',
  },
]