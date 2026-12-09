import { useEffect, useRef } from 'react'
import { useSettingsStore } from '@/stores/settingsStore'

export const Snowfall = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { snowIntensity } = useSettingsStore()

  useEffect(() => {
    if (snowIntensity === 0 || !canvasRef.current) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animationFrameId: number

    // Фиксируем размеры один раз
    const width = window.innerWidth
    const height = window.innerHeight

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = width * dpr
    canvas.height = height * dpr
    ctx.scale(dpr, dpr)

    const particleCounts = [0, 25, 40, 100, 600, 1200]
    const count = particleCounts[snowIntensity] || 0

    const particles: { x: number; y: number; r: number; d: number; s: number; o: number }[] = []

    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 2 + 1,
        d: Math.random() * count,
        s: Math.random() * 1.5 + 0.5,
        o: Math.random() * 0.5 + 0.3,
      })
    }

    let angle = 0
    let lastTime = performance.now()

    const draw = (time: number) => {
      // Считаем время между кадрами
      const dt = time - lastTime
      lastTime = time

      // Нормализуем под 60 FPS (16.67ms на кадр)
      // Если экран 120Hz, dt будет ~8ms, timeScale будет 0.5 -> скорость та же
      const timeScale = dt / 16.67

      ctx.clearRect(0, 0, width, height)
      angle += 0.01 * timeScale

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]

        const x = p.x + Math.sin(angle + p.d) * 20
        const y = p.y

        ctx.beginPath()
        ctx.fillStyle = `rgba(255, 255, 255, ${p.o})`
        ctx.moveTo(x, y)
        ctx.arc(x, y, p.r, 0, Math.PI * 2, true)
        ctx.fill()

        // Умножаем движение на timeScale
        p.y += p.s * timeScale
        p.x += Math.cos(angle + p.d) * 0.5 * timeScale

        if (p.y > height) {
          p.y = -10
          p.x = Math.random() * width
        }
        if (p.x > width) {
          p.x = 0
        } else if (p.x < 0) {
          p.x = width
        }
      }

      animationFrameId = requestAnimationFrame(draw)
    }

    // Запускаем с текущим временем
    draw(performance.now())

    return () => {
      cancelAnimationFrame(animationFrameId)
    }
  }, [snowIntensity])

  if (snowIntensity === 0) return null

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-100"
      style={{
        width: '100vw',
        height: '100dvh',
      }}
    />
  )
}
