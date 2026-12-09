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
    let width = window.innerWidth
    let height = window.innerHeight

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = width * dpr
    canvas.height = height * dpr
    ctx.scale(dpr, dpr)

    const particleCounts = [0, 25, 60, 180, 600, 1200]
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
    let isScrolling = false
    let scrollTimeout: NodeJS.Timeout

    const draw = () => {
      // Пропускаем отрисовку во время скролла — это убирает скачки
      if (!isScrolling) {
        ctx.clearRect(0, 0, width, height)
        angle += 0.01

        for (let i = 0; i < particles.length; i++) {
          const p = particles[i]

          const x = p.x + Math.sin(angle + p.d) * 20
          const y = p.y

          ctx.beginPath()
          ctx.fillStyle = `rgba(255, 255, 255, ${p.o})`
          ctx.moveTo(x, y)
          ctx.arc(x, y, p.r, 0, Math.PI * 2, true)
          ctx.fill()

          p.y += p.s
          p.x += Math.cos(angle + p.d) * 0.5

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
      }

      animationFrameId = requestAnimationFrame(draw)
    }

    draw()

    const handleResize = () => {
      const newWidth = window.innerWidth
      const newHeight = window.innerHeight

      if (newWidth !== width || newHeight !== height) {
        width = newWidth
        height = newHeight
        canvas.width = width * dpr
        canvas.height = height * dpr
        ctx.scale(dpr, dpr)
      }
    }

    const handleScroll = () => {
      isScrolling = true
      clearTimeout(scrollTimeout)
      scrollTimeout = setTimeout(() => {
        isScrolling = false
      }, 150)
    }

    window.addEventListener('resize', handleResize)
    window.addEventListener('scroll', handleScroll, { passive: true })

    return () => {
      cancelAnimationFrame(animationFrameId)
      clearTimeout(scrollTimeout)
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('scroll', handleScroll)
    }
  }, [snowIntensity])

  if (snowIntensity === 0) return null

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-100"
      style={{
        width: '100vw',
        height: '100vh',
        willChange: 'transform',
        touchAction: 'none',
      }}
    />
  )
}
