import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryProvider } from '@/app/queryProvider' // <-- Добавили
import App from './App.tsx'
import './styles/index.css' // или ./index.css, как у тебя было

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryProvider>
      {' '}
      {/* <-- Обернули */}
      <App />
    </QueryProvider>
  </StrictMode>
)
