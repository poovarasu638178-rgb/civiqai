'use client'

import { motion } from 'framer-motion'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { cn, formatNumber, formatChange } from '@/lib/utils'
import type { DataPoint } from '@/lib/api'

interface MetricCardProps {
  metric: DataPoint
  delay?: number
  className?: string
}

export function MetricCard({ metric, delay = 0, className }: MetricCardProps) {
  const isUp = metric.trend === 'up'
  const isDown = metric.trend === 'down'
  const changePositive = (metric.change ?? 0) >= 0

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4 }}
    >
      <div className="h-full flex flex-col justify-between p-4 bg-surface rounded-2xl border border-border shadow-sm">
        <div>
          <div className="flex items-start justify-between gap-2 mb-3">
            <p className="text-[10px] sm:text-xs text-muted font-medium uppercase tracking-wider leading-tight">
              {metric.label}
            </p>
            {metric.trend && (
              <div
                className={cn(
                  'flex items-center gap-1 text-[10px] sm:text-xs font-medium px-1.5 py-0.5 rounded-md whitespace-nowrap flex-shrink-0',
                  isUp && 'text-emerald-400 bg-emerald-400/10',
                  isDown && 'text-critical bg-red-400/10',
                  !isUp && !isDown && 'text-muted bg-white/5',
                )}
              >
                {isUp && <TrendingUp className="w-3 h-3" />}
                {isDown && <TrendingDown className="w-3 h-3" />}
                {!isUp && !isDown && <Minus className="w-3 h-3" />}
                {metric.change !== undefined && (
                  <span>{formatChange(metric.change)}</span>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-end gap-2 mt-auto">
          <span className="text-2xl font-bold text-text">
            {formatNumber(metric.value)}
          </span>
          {metric.unit && (
            <span className="text-xs text-muted mb-0.5">{metric.unit}</span>
          )}
        </div>
      </div>
    </motion.div>
  )
}

interface MetricsGridProps {
  metrics: DataPoint[]
}

export function MetricsGrid({ metrics }: MetricsGridProps) {
  return (
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 items-stretch">
      {metrics.map((metric, i) => (
        <MetricCard key={metric.label} metric={metric} delay={i * 0.1} />
      ))}
    </div>
  )
}
