import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { type ReactNode } from 'react'

// Создаем клиент с базовыми настройками
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30, // ← ДОБАВИТЬ: 2 минуты данные считаются свежими
      gcTime: 1000 * 60 * 10, // ← ДОБАВИТЬ: 10 минут держим в кэше после размонтирования
      refetchOnWindowFocus: false,
      retry: 1,
    },
    mutations: {
      retry: 0, // ← ОПЦИОНАЛЬНО: мутации не ретраить
    },
  },
})

export const QueryProvider = ({ children }: { children: ReactNode }) => {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
}
