import { useEffect, useLayoutEffect, useRef } from 'react'
import { useSettingsStore } from '@/stores/settingsStore'
import { useViewportHeight } from '@/utils/viewportHeight'

export const Snowfall = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { snowIntensity } = useSettingsStore()
  const vh = useViewportHeight()

  // Обновляем ref синхронно до paint
  const heightRef = useRef(vh)
  useLayoutEffect(() => {
    heightRef.current = vh
  }, [vh])

  useEffect(() => {
    if (snowIntensity === 0 || !canvasRef.current) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animationFrameId: number
    const width = window.innerWidth
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    const setup = () => {
      const h = heightRef.current
      canvas.width = width * dpr
      canvas.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    setup()

    const particleCounts = [0, 25, 40, 100, 600, 1200]
    const count = particleCounts[snowIntensity] || 0
    const particles: { x: number; y: number; r: number; d: number; s: number; o: number }[] = []

    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * heightRef.current,
        r: Math.random() * 2 + 1,
        d: Math.random() * count,
        s: Math.random() * 1.5 + 0.5,
        o: Math.random() * 0.5 + 0.3,
      })
    }

    let angle = 0
    let lastTime = performance.now()

    const draw = (time: number) => {
      const height = heightRef.current
      const dt = Math.min(time - lastTime, 50)
      lastTime = time
      const timeScale = dt / 16.67

      ctx.clearRect(0, 0, width, height)
      angle += 0.01 * timeScale

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]
        const x = p.x + Math.sin(angle + p.d) * 20
        const y = p.y

        ctx.beginPath()
        ctx.fillStyle = `rgba(255, 255, 255, ${p.o})`
        ctx.arc(x, y, p.r, 0, Math.PI * 2, true)
        ctx.fill()

        p.y += p.s * timeScale
        p.x += Math.cos(angle + p.d) * 0.5 * timeScale

        if (p.y > height) {
          p.y = -10
          p.x = Math.random() * width
        }
        if (p.x > width) p.x = 0
        else if (p.x < 0) p.x = width
      }

      animationFrameId = requestAnimationFrame(draw)
    }

    draw(performance.now())

    return () => cancelAnimationFrame(animationFrameId)
  }, [snowIntensity])

  if (snowIntensity === 0) return null

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed top-0 left-0 z-100"
      style={{ width: '100vw', height: `${vh}px` }}
    />
  )
}
