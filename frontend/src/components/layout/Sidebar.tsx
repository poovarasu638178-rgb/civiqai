'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import Image from 'next/image'
import { motion, AnimatePresence } from 'framer-motion'
import { useUI } from '@/context/UIContext'
import {
  LayoutDashboard, LineChart, Zap, Map, Bell, Database,
  ChevronLeft, ChevronRight, Activity, Globe, X
} from 'lucide-react'
import { cn, USE_CASE_META } from '@/lib/utils'

const NAV_ITEMS = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/insights', icon: LineChart, label: 'Insights' },
  { href: '/actions', icon: Zap, label: 'Actions' },
  { href: '/explorer', icon: Database, label: 'Explorer' },
  { href: '/alerts', icon: Bell, label: 'Alerts' },
]

const USE_CASES = Object.entries(USE_CASE_META).map(([id, meta]) => ({
  id,
  ...meta,
}))

interface SidebarProps {
  activeUseCase?: string
  onUseCaseChange?: (id: string) => void
}

export default function Sidebar({ activeUseCase, onUseCaseChange }: SidebarProps) {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const { sidebarOpen, setSidebarOpen } = useUI()

  return (
    <>
      {/* Mobile Backdrop */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[1005] lg:hidden"
          />
        )}
      </AnimatePresence>

      <motion.aside
        animate={{ width: collapsed ? 64 : 240 }}
        transition={{ duration: 0.2, ease: 'easeInOut' }}
        className={cn(
          "flex flex-col h-screen glass border-r border-border z-[1010] overflow-hidden",
          "fixed top-0 left-0 lg:static transition-transform duration-300 ease-in-out",
          sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Logo */}
        <div className="flex items-center justify-between p-4 border-b border-border min-h-[64px]">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 bg-white/5 overflow-hidden">
              <Image src="/logo.png" alt="CiviqAI Logo" width={32} height={32} className="object-contain w-full h-full" />
            </div>
            <AnimatePresence>
              {!collapsed && (
                <motion.div
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.15 }}
                >
                  <span className="font-bold text-text text-sm">CiviqAI</span>
                  <div className="text-[10px] text-muted">Intelligence Platform</div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          
          {/* Mobile Close Button */}
          <button 
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 btn-ghost rounded-md"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

      {/* Navigation */}
      <nav className="flex-1 p-2 space-y-1 overflow-y-auto pb-8">
        <div className={cn('mb-2', collapsed && 'hidden')}>
          <p className="text-[10px] font-semibold text-slate-600 uppercase tracking-wider px-2 py-1">
            Navigation
          </p>
        </div>

        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href || pathname?.startsWith(item.href + '/')
          return (
            <Link key={item.href} href={item.href} onClick={() => setSidebarOpen(false)}>
              <div
                className={cn(
                  'sidebar-item',
                  active && 'active',
                  collapsed && 'justify-center px-2',
                )}
                title={collapsed ? item.label : undefined}
              >
                <item.icon className="w-4 h-4 flex-shrink-0" />
                <AnimatePresence>
                  {!collapsed && (
                    <motion.span
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.1 }}
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </Link>
          )
        })}

        {/* Use Cases */}
        {!collapsed && (
          <div className="mt-4">
            <p className="text-[10px] font-semibold text-slate-600 uppercase tracking-wider px-2 py-1 mb-1">
              Use Cases
            </p>
            {USE_CASES.map((uc) => (
              <button
                key={uc.id}
                onClick={() => {
                  onUseCaseChange?.(uc.id)
                  setSidebarOpen(false)
                }}
                className={cn(
                  'sidebar-item w-full text-left',
                  activeUseCase === uc.id && 'active',
                )}
              >
                <span className="w-4 h-4 flex items-center justify-center text-[14px] flex-shrink-0 leading-none">{uc.icon}</span>
                <span className="truncate text-xs">{uc.name}</span>
              </button>
            ))}
          </div>
        )}
      </nav>

      {/* Status */}
      {!collapsed && (
        <div className="p-3 border-t border-border">
          <div className="glass rounded-lg p-2.5 space-y-1.5">
            <div className="flex items-center gap-2 text-xs">
              <div className="status-dot online" />
              <span className="text-muted">Gemini 1.5 Flash</span>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <Activity className="w-3 h-3 text-accent" />
              <span className="text-muted">6 datasets live</span>
            </div>
          </div>
        </div>
      )}

      {/* Collapse button */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="hidden lg:flex p-2 items-center justify-center border-t border-border hover:bg-white/5 transition-colors"
      >
        {collapsed ? (
          <ChevronRight className="w-4 h-4 text-muted" />
        ) : (
          <ChevronLeft className="w-4 h-4 text-muted" />
        )}
      </button>
    </motion.aside>
    </>
  )
}
