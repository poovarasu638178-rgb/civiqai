'use client'

import { useState } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { useUI } from '@/context/UIContext'
import { useTheme } from '@/context/ThemeContext'
import { Bell, Search, Globe, ChevronDown, User, Menu, Moon, Sun } from 'lucide-react'
import { cn, USE_CASE_META } from '@/lib/utils'

const LANGUAGES = [
  { code: 'en', label: 'English', flag: '🇺🇸' },
  { code: 'hi', label: 'हिन्दी', flag: '🇮🇳' },
  { code: 'id', label: 'Bahasa', flag: '🇮🇩' },
  { code: 'ja', label: '日本語', flag: '🇯🇵' },
  { code: 'vi', label: 'Tiếng Việt', flag: '🇻🇳' },
  { code: 'tl', label: 'Filipino', flag: '🇵🇭' },
  { code: 'th', label: 'ไทย', flag: '🇹🇭' },
]

interface NavbarProps {
  title?: string
  subtitle?: string
  alertCount?: number
  language?: string
  onLanguageChange?: (lang: string) => void
}

export default function Navbar({
  title = 'Dashboard',
  subtitle,
  alertCount = 3,
  language = 'en',
  onLanguageChange,
}: NavbarProps) {
  const [langOpen, setLangOpen] = useState(false)

  const { toggleSidebar } = useUI()
  const { theme, toggleTheme } = useTheme()

  const currentLang = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0]

  return (
    <header className="glass border-b border-border sticky top-0 z-[1000] flex items-center justify-between px-4 sm:px-6 h-16">
      {/* Left: Title */}
      <div className="flex items-center gap-3">
        <button 
          onClick={toggleSidebar} 
          className="lg:hidden btn-ghost p-1.5 flex items-center justify-center"
        >
          <Menu className="w-4 h-4 text-muted" />
        </button>
        <div>
          <h1 className="text-sm font-semibold text-text">{title}</h1>
          {subtitle && <p className="text-xs text-muted hidden sm:block">{subtitle}</p>}
        </div>
      </div>

      {/* Right: Controls */}
      <div className="flex items-center gap-3">
        {/* Dark Mode Toggle */}
        <button 
          onClick={toggleTheme}
          className="relative btn-ghost p-2 text-muted hover:text-text transition-colors"
          title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
        >
          {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        </button>

        {/* Language Picker */}
        <div className="relative">
          <button
            onClick={() => setLangOpen(!langOpen)}
            className="btn-ghost flex items-center gap-2 text-xs"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{currentLang.flag} {currentLang.label}</span>
            <ChevronDown className="w-3 h-3" />
          </button>

          {langOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="absolute right-0 top-full mt-1 w-40 bg-surface shadow-2xl shadow-black/50 rounded-xl border border-border p-1 z-[1000] max-h-60 overflow-y-auto"
            >
              {LANGUAGES.map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => {
                    onLanguageChange?.(lang.code)
                    setLangOpen(false)
                  }}
                  className={`flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm transition-colors ${
                    language === lang.code
                      ? 'bg-accent/10 text-accent'
                      : 'text-muted hover:bg-surface-2 hover:text-text'
                  }`}
                >
                  <span>{lang.flag}</span>
                  <span>{lang.label}</span>
                </button>
              ))}
            </motion.div>
          )}
        </div>

        {/* Alerts */}
        <Link href="/alerts">
          <button className="relative btn-ghost p-2">
            <Bell className="w-4 h-4" />
            {alertCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-critical text-[9px] font-bold text-white flex items-center justify-center">
                {alertCount}
              </span>
            )}
          </button>
        </Link>

        {/* Avatar */}
        <div className="w-7 h-7 rounded-full bg-accent flex items-center justify-center">
          <User className="w-4 h-4 text-white" />
        </div>
      </div>
    </header>
  )
}
