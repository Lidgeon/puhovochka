import { useEffect, useRef } from 'react'
import { useSettingsStore } from '@/stores/settingsStore' // Укажи правильный путь к стору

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

    // Настраиваем размер канваса под экран с учетом retina
    const dpr = Math.min(window.devicePixelRatio || 1, 2) // Ограничиваем до 2 для производительности
    canvas.width = width * dpr
    canvas.height = height * dpr
    ctx.scale(dpr, dpr)

    // Количество снежинок в зависимости от интенсивности (0-5)
    const particleCounts = [0, 40, 120, 250, 600, 1200]
    const count = particleCounts[snowIntensity] || 0

    const particles: { x: number; y: number; r: number; d: number; s: number; o: number }[] = []

    // Создаем снежинки
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 2 + 1, // Радиус от 1 до 3
        d: Math.random() * count, // Плотность/смещение
        s: Math.random() * 1.5 + 0.5, // Скорость падения
        o: Math.random() * 0.5 + 0.3, // Прозрачность
      })
    }

    let angle = 0

    const draw = () => {
      ctx.clearRect(0, 0, width, height)

      // Легкое покачивание снега (ветер)
      angle += 0.01

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]

        // Движение по X (синусоида) и по Y (падение)
        const x = p.x + Math.sin(angle + p.d) * 20
        const y = p.y

        ctx.beginPath()
        ctx.fillStyle = `rgba(255, 255, 255, ${p.o})`
        ctx.moveTo(x, y)
        ctx.arc(x, y, p.r, 0, Math.PI * 2, true)
        ctx.fill()

        // Обновляем позицию
        p.y += p.s
        p.x += Math.cos(angle + p.d) * 0.5

        // Если снежинка упала за нижний край - переносим наверх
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

    draw()

    // Обработка изменения размера окна
    const handleResize = () => {
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = width * dpr
      canvas.height = height * dpr
      ctx.scale(dpr, dpr)
    }

    window.addEventListener('resize', handleResize)

    return () => {
      cancelAnimationFrame(animationFrameId)
      window.removeEventListener('resize', handleResize)
    }
  }, [snowIntensity])

  if (snowIntensity === 0) return null

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-100 w-full h-full"
      style={{ width: '100vw', height: '100vh' }}
    />
  )
}
