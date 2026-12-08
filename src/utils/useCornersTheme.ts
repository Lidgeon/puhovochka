import { useEffect, useState } from 'react'

export const useCornersTheme = () => {
  const [isSharp, setIsSharp] = useState<boolean>(() => {
    return localStorage.getItem('sharp-corners') === 'true'
  })

  useEffect(() => {
    if (isSharp) {
      document.documentElement.classList.add('sharp-corners')
      localStorage.setItem('sharp-corners', 'true')
    } else {
      document.documentElement.classList.remove('sharp-corners')
      localStorage.setItem('sharp-corners', 'false')
    }
  }, [isSharp])

  return { isSharp, setIsSharp }
}