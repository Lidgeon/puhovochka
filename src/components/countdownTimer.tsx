import { useEffect, useState } from 'react'

interface CountdownTimerProps {
  endsAt: string | null
}

export const CountdownTimer = ({ endsAt }: CountdownTimerProps) => {
  const [timeLeft, setTimeLeft] = useState<{ d: number; h: number; m: number; s: number } | null>(
    null
  )

  useEffect(() => {
    if (!endsAt) return

    const calculateTimeLeft = () => {
      const difference = +new Date(endsAt) - +new Date()
      if (difference <= 0) {
        setTimeLeft({ d: 0, h: 0, m: 0, s: 0 })
        return
      }

      setTimeLeft({
        d: Math.floor(difference / (1000 * 60 * 60 * 24)),
        h: Math.floor((difference / (1000 * 60 * 60)) % 24),
        m: Math.floor((difference / 1000 / 60) % 60),
        s: Math.floor((difference / 1000) % 60),
      })
    }

    calculateTimeLeft()
    const timer = setInterval(calculateTimeLeft, 1000)

    return () => clearInterval(timer)
  }, [endsAt])

  if (!timeLeft) return null

  // Если время вышло
  if (timeLeft.d === 0 && timeLeft.h === 0 && timeLeft.m === 0 && timeLeft.s === 0) {
    return <span className="text-red-500 font-medium">время вышло</span>
  }

  // Форматируем с ведущими нулями
  const format = (num: number) => String(num).padStart(2, '0')

  return (
    <span className="font-mono text-foreground font-medium tabular-nums">
      {timeLeft.d > 0 && <span className="mr-1">{timeLeft.d} д.</span>}
      {format(timeLeft.h)}:{format(timeLeft.m)}:{format(timeLeft.s)}
    </span>
  )
}
