import { useSettingsStore } from '@/stores/settingsStore'

interface GarlandProps {
  isEnabled: boolean
}

// Палитры цветов для каждой темы (храним прямо в массивах)
const GARLAND_THEMES: Record<string, string[]> = {
  gold: ['#fffFFD', '#ffcc00', '#FFF6BE', '#FFE121'],
  // Новогодняя: Красный, Зеленый, Желтый, Синий
  red: ['#ff3333', '#00cc44', '#ffcc00', '#0066ff'],
  ice: ['#E3EDFF', '#00e5ff', '#BEEEFF', '#4BA8FF'],
  purple: ['#f50057', '#d500f9', '#f50057', '#d500f9'],
  rainbow: ['#ff0000', '#ffa500', '#ffff00', '#008000', '#0000ff', '#4b0082', '#ee82ee'],
}

export const Garland = ({ isEnabled }: GarlandProps) => {
  const garlandTheme = useSettingsStore((s) => s.garlandTheme)

  if (!isEnabled) return null

  const totalLights = 36
  const lights = []

  // Берем палитру для текущей темы (если темы нет в списке — берем золотую)
  const palette = GARLAND_THEMES[garlandTheme] || GARLAND_THEMES.gold

  for (let i = 0; i < totalLights; i++) {
    const x = i / (totalLights - 1)
    const archIndex = Math.floor(x * 3)
    const localX = x * 3 - archIndex
    const maxSag = archIndex === 1 ? 30 : 22
    const sag = Math.sin(localX * Math.PI) * maxSag

    const delay = `${(i % 5) * 0.3}s`
    const size = i % 3 === 0 ? 6 : 4

    // Выбираем цвет из палитры по кругу
    const color = palette[i % palette.length]

    // Генерируем тень на основе выбранного цвета (добавляем прозрачность)
    const shadow = `0 0 6px 2px ${color}80, 0 0 12px 4px ${color}40`

    lights.push(
      <div
        key={i}
        className="absolute rounded-full keep-rounded"
        style={{
          left: `${x * 100}%`,
          top: `${sag}px`,
          width: `${size}px`,
          height: `${size}px`,
          background: color,
          boxShadow: shadow,
          animation: `garlandGlow 2s ease-in-out infinite`,
          animationDelay: delay,
        }}
      />
    )
  }

  return (
    <div className="absolute -top-5 -left-4 -right-4 h-14 pointer-events-none z-50 overflow-visible">
      <svg
        className="absolute top-0 left-0 w-full h-full overflow-visible"
        viewBox="0 0 100 40"
        preserveAspectRatio="none"
      >
        <path
          d="M 0,0 Q 16.66, 24 33.33, 0 Q 50, 36 66.66, 0 Q 83.33, 24 100, 0"
          fill="none"
          stroke="rgba(255, 255, 255, 0.15)"
          strokeWidth="0.5"
        />
      </svg>

      {lights}

      <style>{`
        @keyframes garlandGlow {
          0%, 100% { opacity: 1; filter: brightness(1.3); transform: scale(1); }
          50% { opacity: 0.5; filter: brightness(0.7); transform: scale(0.9); }
        }
      `}</style>
    </div>
  )
}
