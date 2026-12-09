import { useSyncExternalStore } from 'react'

// Глобальный кэш максимума
let maxHeight = typeof window !== 'undefined' ? window.innerHeight : 0
const listeners = new Set<() => void>()

function recompute() {
  const vv = window.visualViewport
  const h = vv ? vv.height : window.innerHeight
  if (h > maxHeight) {
    maxHeight = h
    document.documentElement.style.setProperty('--vh', `${maxHeight}px`)
    listeners.forEach((l) => l())
  }
}

function subscribe(callback: () => void) {
  listeners.add(callback)
  
  // Инициализация при первой подписке
  if (listeners.size === 1) {
    const vv = window.visualViewport
    const onChange = () => recompute()
    vv?.addEventListener('resize', onChange)
    window.addEventListener('resize', onChange)
    
    return () => {
      vv?.removeEventListener('resize', onChange)
      window.removeEventListener('resize', onChange)
      listeners.delete(callback)
    }
  }
  
  return () => listeners.delete(callback)
}

function getSnapshot() {
  return maxHeight
}

export function useViewportHeight() {
  return useSyncExternalStore(subscribe, getSnapshot, () => 100)
}