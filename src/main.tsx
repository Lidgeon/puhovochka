import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryProvider } from '@/app/queryProvider'
import App from './App.tsx'
import './styles/index.css'

// Глобальный обработчик обрывов чанков
window.addEventListener('unhandledrejection', (event) => {
  const reason = event.reason
  const message = String(reason?.message || reason || '')

  // Типичные признаки обрыва чанка
  const isChunkError =
    reason?.name === 'ChunkLoadError' ||
    message.includes('Loading chunk') ||
    message.includes('Loading CSS chunk') ||
    message.includes('Failed to fetch dynamically imported module') ||
    message.includes('ChunkLoadError')

  if (isChunkError) {
    event.preventDefault()

    // Помечаем, что уже пытались перезагрузить — защита от зацикливания
    const key = 'chunk-reload-attempted'
    if (!sessionStorage.getItem(key)) {
      sessionStorage.setItem(key, '1')
      // Небольшая задержка, чтобы пользователь увидел фолбек
      setTimeout(() => window.location.reload(), 500)
    } else {
      // Вторая попытка не помогла — чистим метку и показываем, что связь плохая
      sessionStorage.removeItem(key)
      console.warn('Повторная ошибка загрузки. Проверьте подключение.')
    }
  }
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryProvider>
      <App />
    </QueryProvider>
  </StrictMode>
)
