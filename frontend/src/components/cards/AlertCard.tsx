'use client'

import { motion } from 'framer-motion'
import { AlertTriangle, AlertCircle, Info, CheckCircle, X } from 'lucide-react'
import { cn, SEVERITY_COLORS, SEVERITY_BG } from '@/lib/utils'
import { USE_CASE_META } from '@/lib/utils'
import type { AlertEvent } from '@/lib/api'
import AIResponse from '@/components/AIResponse'

const SEVERITY_ICONS = {
  low: Info,
  medium: AlertCircle,
  high: AlertTriangle,
  critical: AlertTriangle,
}

interface AlertCardProps {
  event: AlertEvent
  onAcknowledge?: (id: string) => void
  delay?: number
}

export default function AlertCard({ event, onAcknowledge, delay = 0 }: AlertCardProps) {
  const Icon = SEVERITY_ICONS[event.severity]
  const useCaseMeta = USE_CASE_META[event.use_case]

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      transition={{ delay, duration: 0.3 }}
      className={cn(
        'glass rounded-xl border p-4 flex items-start gap-3',
        SEVERITY_BG[event.severity],
        event.acknowledged && 'opacity-50',
      )}
    >
      <div
        className={cn(
          'w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0',
          SEVERITY_BG[event.severity],
        )}
      >
        <Icon className={cn('w-4 h-4', SEVERITY_COLORS[event.severity])} />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs font-semibold text-text truncate">{event.rule_name}</span>
          <span
            className={cn(
              'text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded-full border flex-shrink-0',
              SEVERITY_BG[event.severity],
              SEVERITY_COLORS[event.severity],
            )}
          >
            {event.severity}
          </span>
        </div>

        <div className="mb-2">
          <AIResponse text={event.message} className="text-xs" />
        </div>

        <div className="flex items-center gap-3 text-[10px] text-muted">
          <span>
            {useCaseMeta?.icon} {useCaseMeta?.name || event.use_case}
          </span>
          <span>
            {event.metric}: <strong className={SEVERITY_COLORS[event.severity]}>{event.current_value.toFixed(1)}</strong>
            {' '}&gt; {event.threshold}
          </span>
          <span>{new Date(event.triggered_at).toLocaleTimeString()}</span>
        </div>
      </div>

      {!event.acknowledged && onAcknowledge && (
        <button
          onClick={() => onAcknowledge(event.id)}
          className="flex-shrink-0 w-6 h-6 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center transition-colors"
          title="Acknowledge"
        >
          <X className="w-3 h-3 text-muted" />
        </button>
      )}

      {event.acknowledged && (
        <CheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
      )}
    </motion.div>
  )
}
