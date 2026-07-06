import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatNumber(value: number, decimals = 1): string {
  if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(decimals)}B`
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(decimals)}M`
  if (value >= 1_000) return `${(value / 1_000).toFixed(decimals)}K`
  return value.toFixed(decimals)
}

export function formatChange(change?: number): string {
  if (change === undefined || change === null) return ''
  const prefix = change >= 0 ? '+' : ''
  return `${prefix}${change.toFixed(1)}%`
}

export function cleanMarkdown(text: string): string {
  if (!text) return ''
  return text
    // Replace markdown headers with just the text
    .replace(/^#{1,6}\s+/gm, '')
    // Remove bold and italic (asterisks and underscores)
    .replace(/(\*\*|__|\*|_)(.*?)\1/g, '$2')
    // Remove triple asterisks
    .replace(/\*\*\*(.*?)\*\*\*/g, '$1')
    // Convert asterisk bullet points to proper bullet characters, preserving indentation
    .replace(/^(\s*)\*\s+/gm, '$1• ')
    // Remove any remaining stray bold/italic markers
    .replace(/\*\*/g, '')
    .trim()
}

export const SEVERITY_COLORS = {
  low: 'text-success',
  medium: 'text-warning',
  high: 'text-critical',
  critical: 'text-critical',
} as const

export const SEVERITY_BG = {
  low: 'bg-success/10 border-success/20',
  medium: 'bg-warning/10 border-warning/20',
  high: 'bg-critical/10 border-critical/20',
  critical: 'bg-critical/10 border-critical/20',
} as const

export const PRIORITY_COLORS = {
  critical: '#DC2626',
  high: '#DC2626',
  medium: '#D97706',
  low: '#16A34A',
} as const

export const USE_CASE_META: Record<string, { name: string; icon: string; color: string }> = {
  disaster_response: { name: 'Disaster Response', icon: '🌊', color: '#ef4444' },
  healthcare: { name: 'Healthcare', icon: '🏥', color: '#f59e0b' },
  energy: { name: 'Energy', icon: '⚡', color: '#06b6d4' },
  public_safety: { name: 'Public Safety', icon: '🛡️', color: '#8b5cf6' },
  environment: { name: 'Environment', icon: '🌱', color: '#10b981' },
  education: { name: 'Education', icon: '📚', color: '#3b82f6' },
  urban_mobility: { name: 'Urban Mobility', icon: '🚦', color: '#f97316' },
  food_security: { name: 'Food Security', icon: '🌾', color: '#eab308' },
}
