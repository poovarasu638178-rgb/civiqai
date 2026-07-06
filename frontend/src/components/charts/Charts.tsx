'use client'

import {
  AreaChart as RechartsAreaChart,
  Area,
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts'
import { motion } from 'framer-motion'
import type { ChartData } from '@/lib/api'

interface ChartProps {
  data: ChartData
  height?: number
  className?: string
}

const CustomTooltip = ({ active, payload, label }: {
  active?: boolean
  payload?: Array<{ name: string; value: number; color: string }>
  label?: string
}) => {
  if (!active || !payload?.length) return null
  return (
    <div className="glass rounded-xl p-3 border border-border text-xs">
      <p className="text-muted mb-2 font-medium">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-muted">{p.name}:</span>
          <span className="text-text font-semibold">{Number(p.value).toLocaleString()}</span>
        </div>
      ))}
    </div>
  )
}

export function AreaChartComponent({ data, height = 220, className }: ChartProps) {
  const chartData = data.labels.map((label, i) => {
    const point: Record<string, unknown> = { name: label }
    data.datasets.forEach((ds) => { point[ds.label] = ds.data[i] ?? 0 })
    return point
  })

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
      className={className}
    >
      <p className="text-xs font-semibold text-muted mb-3">{data.title}</p>
      <ResponsiveContainer width="100%" height={height}>
        <RechartsAreaChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
          <defs>
            {data.datasets.map((ds, i) => (
              <linearGradient key={ds.label} id={`gradient-${i}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={ds.color || '#06b6d4'} stopOpacity={0.2} />
                <stop offset="95%" stopColor={ds.color || '#06b6d4'} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
          <XAxis
            dataKey="name"
            tick={{ fill: '#64748b', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value) => {
              const date = new Date(value)
              if (!isNaN(date.getTime()) && String(value).includes('-') && String(value).length >= 7) {
                return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
              }
              return value
            }}
          />
          <YAxis
            tick={{ fill: '#64748b', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value) => {
              if (value >= 1000000) return (value / 1000000).toFixed(1) + 'M'
              if (value >= 1000) return (value / 1000).toFixed(0) + 'K'
              return value
            }}
          />
          <Tooltip content={<CustomTooltip />} />
          {data.datasets.map((ds, i) => (
            <Area
              key={ds.label}
              type="monotone"
              dataKey={ds.label}
              stroke={ds.color || '#06b6d4'}
              strokeWidth={2}
              fill={`url(#gradient-${i})`}
              dot={false}
              activeDot={{ r: 4, fill: ds.color || '#06b6d4' }}
            />
          ))}
        </RechartsAreaChart>
      </ResponsiveContainer>
    </motion.div>
  )
}

export function BarChartComponent({ data, height = 220, className }: ChartProps) {
  const chartData = data.labels.map((label, i) => {
    const point: Record<string, unknown> = { name: label }
    data.datasets.forEach((ds) => { point[ds.label] = ds.data[i] ?? 0 })
    return point
  })

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6 }}
      className={className}
    >
      <p className="text-xs font-semibold text-muted mb-3">{data.title}</p>
      <ResponsiveContainer width="100%" height={height}>
        <RechartsBarChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fill: '#64748b', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value) => {
              const date = new Date(value)
              if (!isNaN(date.getTime()) && String(value).includes('-') && String(value).length >= 7) {
                return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
              }
              return value
            }}
          />
          <YAxis
            tick={{ fill: '#64748b', fontSize: 10 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(value) => {
              if (value >= 1000000) return (value / 1000000).toFixed(1) + 'M'
              if (value >= 1000) return (value / 1000).toFixed(0) + 'K'
              return value
            }}
          />
          <Tooltip content={<CustomTooltip />} />
          {data.datasets.map((ds, i) => (
            <Bar
              key={ds.label}
              dataKey={ds.label}
              fill={ds.color || '#06b6d4'}
              radius={[4, 4, 0, 0]}
            />
          ))}
        </RechartsBarChart>
      </ResponsiveContainer>
    </motion.div>
  )
}

export function ChartRenderer({ data, height, className }: ChartProps) {
  if (!data) return null
  if (data.type === 'bar') {
    return <BarChartComponent data={data} height={height} className={className} />
  }
  return <AreaChartComponent data={data} height={height} className={className} />
}
