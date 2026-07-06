'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle, Clock, AlertTriangle, Zap, Users, Target, ChevronDown, ChevronUp } from 'lucide-react'
import { cn, PRIORITY_COLORS } from '@/lib/utils'
import type { ActionItem } from '@/lib/api'
import AIResponse from '@/components/AIResponse'

const EFFORT_LABEL = {
  immediate: { label: 'Immediate', icon: Zap, color: 'text-critical' },
  short_term: { label: '1-3 Months', icon: Clock, color: 'text-warning' },
  long_term: { label: '3-12 Months', icon: Clock, color: 'text-accent' },
}

interface ActionCardProps {
  action: ActionItem
  delay?: number
  onStatusChange?: (id: string, status: ActionItem['status']) => void
}

export default function ActionCard({ action, delay = 0, onStatusChange }: ActionCardProps) {
  const [expanded, setExpanded] = useState(false)
  const effortInfo = EFFORT_LABEL[action.effort]
  const priorityColor = PRIORITY_COLORS[action.priority]

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4 }}
      className="glass rounded-2xl border border-border overflow-hidden glass-hover"
    >
      {/* Priority stripe */}
      <div
        className="h-0.5 w-full"
        style={{ background: `linear-gradient(90deg, ${priorityColor}, transparent)` }}
      />

      <div className="p-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span
                className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full"
                style={{
                  color: priorityColor,
                  background: `${priorityColor}15`,
                  border: `1px solid ${priorityColor}30`,
                }}
              >
                {action.priority}
              </span>
              <span className={cn('flex items-center gap-1 text-[10px]', effortInfo.color)}>
                <effortInfo.icon className="w-3 h-3" />
                {effortInfo.label}
              </span>
            </div>
            <h3 className="text-sm font-semibold text-text">{action.title}</h3>
          </div>

          {/* Impact Score */}
          <div className="flex flex-col items-center flex-shrink-0">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold"
              style={{
                background: `conic-gradient(${priorityColor} ${action.impact}%, rgba(255,255,255,0.05) 0%)`,
              }}
            >
              <div className="w-7 h-7 rounded-full bg-surface-2 flex items-center justify-center text-[10px] font-bold text-text">
                {action.impact}
              </div>
            </div>
            <span className="text-[9px] text-muted mt-0.5">impact</span>
          </div>
        </div>

        <div className="pt-2 mb-3">
          <AIResponse text={action.description} className="text-xs" />
        </div>

        {/* Stakeholders */}
        <div className="flex items-center gap-1.5 mb-3 flex-wrap">
          <Users className="w-3 h-3 text-muted" />
          {action.stakeholders.slice(0, 3).map((s) => (
            <span key={s} className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-muted">
              {s}
            </span>
          ))}
          {action.stakeholders.length > 3 && (
            <span className="text-[10px] text-muted">+{action.stakeholders.length - 3}</span>
          )}
        </div>

        {/* Expand / Collapse */}
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-1 text-[11px] text-accent hover:opacity-80 transition-opacity"
        >
          {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          {expanded ? 'Show less' : 'View KPIs & Cost'}
        </button>

        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-3 space-y-2.5"
          >
            {action.estimated_cost && (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-muted">Est. Cost:</span>
                <span className="text-text font-medium">{action.estimated_cost}</span>
              </div>
            )}
            {action.kpis.length > 0 && (
              <div>
                <p className="text-[10px] text-muted mb-1.5 flex items-center gap-1">
                  <Target className="w-3 h-3" /> Success KPIs
                </p>
                <div className="space-y-1">
                  {action.kpis.map((kpi) => (
                    <div key={kpi} className="flex items-center gap-2 text-xs text-muted">
                      <CheckCircle className="w-3 h-3 text-success flex-shrink-0" />
                      {kpi}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* Status */}
        {onStatusChange && (
          <div className="mt-4 pt-3 border-t border-border flex items-center justify-between">
            <span className="text-[10px] text-muted">Status</span>
            <div className="flex gap-1.5">
              {(['pending', 'in_progress', 'completed'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => onStatusChange(action.id, s)}
                  className={cn(
                    'text-[10px] px-2 py-0.5 rounded-full transition-all',
                    action.status === s
                      ? 'bg-accent/20 text-accent border border-accent/30'
                      : 'bg-white/5 text-muted border border-transparent hover:border-border',
                  )}
                >
                  {s.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  )
}
