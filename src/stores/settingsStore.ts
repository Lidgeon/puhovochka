import { create } from 'zustand'

interface SettingsState {
  isGarlandEnabled: boolean
  setIsGarlandEnabled: (value: boolean) => void
  garlandTheme: string
  setGarlandTheme: (theme: string) => void
  snowIntensity: number
  setSnowIntensity: (value: number) => void
}

export const useSettingsStore = create<SettingsState>((set) => ({
  isGarlandEnabled: localStorage.getItem('garlandEnabled') === 'true',
  setIsGarlandEnabled: (value) => {
    localStorage.setItem('garlandEnabled', String(value))
    set({ isGarlandEnabled: value })
  },
  snowIntensity: Number(localStorage.getItem('snowIntensity')) || 0,
  setSnowIntensity: (value) => {
    localStorage.setItem('snowIntensity', String(value))
    set({ snowIntensity: value })
  },
  
  // 👇 НОВОЕ:
  garlandTheme: localStorage.getItem('garlandTheme') || 'gold',
  setGarlandTheme: (theme) => {
    localStorage.setItem('garlandTheme', theme)
    set({ garlandTheme: theme })
  },
}))
