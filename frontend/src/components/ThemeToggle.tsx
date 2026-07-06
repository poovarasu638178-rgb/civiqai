'use client'

import { Sun, Moon } from 'lucide-react'
import { useTheme } from '@/context/ThemeContext'

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'

  return (
    <button
      onClick={toggleTheme}
      className={`flex items-center justify-center w-10 h-10 rounded-full border transition-all duration-200 ${
        isDark 
          ? 'bg-black border-white text-white hover:bg-white/10' 
          : 'bg-white border-black text-black hover:bg-black/5'
      }`}
      aria-label="Toggle dark mode"
    >
      {isDark ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
    </button>
  )
}
