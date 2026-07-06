'use client'

import { motion } from 'framer-motion'
import { cn, SEVERITY_COLORS, SEVERITY_BG } from '@/lib/utils'

interface InsightCardProps {
  title: string
  content: string
  severity?: 'low' | 'medium' | 'high' | 'critical'
  icon?: string
  delay?: number
  className?: string
}

export default function InsightCard({
  title,
  content,
  severity = 'low',
  icon,
  delay = 0,
  className,
}: InsightCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4 }}
      className={cn(
        'glass rounded-2xl p-5 border',
        SEVERITY_BG[severity],
        className,
      )}
    >
      <div className="flex items-start gap-3 mb-3">
        {icon && <span className="text-xl">{icon}</span>}
        <div className="flex-1">
          <div className="flex items-center justify-between gap-2 mb-1">
            <h3 className="text-sm font-semibold text-text">{title}</h3>
            <span
              className={cn(
                'text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border',
                SEVERITY_BG[severity],
                SEVERITY_COLORS[severity],
              )}
            >
              {severity}
            </span>
          </div>
          <p className="text-xs text-muted leading-relaxed">{content}</p>
        </div>
      </div>
    </motion.div>
  )
}
