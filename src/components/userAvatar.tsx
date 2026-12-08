interface UserAvatarProps {
  profile: {
    avatar_url: string | null
    avatar_x: number | null
    avatar_y: number | null
  }
}

export const UserAvatar = ({ profile }: UserAvatarProps) => {
  if (profile.avatar_url) {
    return (
      <img
        src={profile.avatar_url}
        alt="Аватар"
        className="w-24 h-24 rounded-full object-cover ring-1 ring-border"
      />
    )
  }

  // Берем координаты из базы (если null, то 0)
  const x = profile.avatar_x ?? 0
  const y = profile.avatar_y ?? 0

  return (
    <div className="w-24 h-24 rounded-full ring-1 ring-border overflow-hidden bg-muted relative">
      <img
        src="/avatar-canvas.jpg"
        alt="Аватар"
        className="absolute max-w-none"
        style={{
          // Сдвигаем картинку влево и вверх
          left: `-${x}px`,
          top: `-${y}px`,
          // Указываем реальный размер картинки (если она 1280x720, оставь так)
          width: '1280px',
          height: '720px',
          // Запрещаем браузеру сжимать картинку
          objectFit: 'none',
        }}
      />
    </div>
  )
}
