'use client'

import { useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Bot, User, RefreshCw } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ChartRenderer } from '@/components/charts/Charts'
import { MetricsGrid } from '@/components/cards/MetricCard'
import AIResponse from '@/components/AIResponse'
import type { Message } from '@/hooks/useChat'

interface MessageBubbleProps {
  message: Message
  onRetry?: () => void
  isLast?: boolean
}

export function MessageBubble({ message, onRetry, isLast }: MessageBubbleProps) {
  const isUser = message.role === 'user'

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn('flex gap-3', isUser ? 'flex-row-reverse' : 'flex-row')}
    >
      {/* Avatar */}
      <div
        className={cn(
          'w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-1',
          isUser
            ? 'bg-surface-2'
            : 'bg-accent',
        )}
      >
        {isUser ? <User className="w-3.5 h-3.5 text-text" /> : <Bot className="w-3.5 h-3.5 text-white" />}
      </div>

      <div className={cn('flex-1 max-w-[85%]', isUser ? 'items-end' : 'items-start')}>
        {/* Data panels (metrics + chart) — only for assistant */}
        {!isUser && message.data && (
          <div className="mb-3 space-y-3">
            {message.data.metrics && message.data.metrics.length > 0 && (
              <MetricsGrid metrics={message.data.metrics} />
            )}
            {message.data.chart && (
              <div className="glass rounded-xl p-4 border border-border">
                <ChartRenderer data={message.data.chart} height={180} />
              </div>
            )}
            {message.data.sql_query && (
              <div className="glass rounded-lg p-3 border border-border">
                <p className="text-[10px] text-muted mb-1.5 font-semibold uppercase tracking-wider">SQL Query</p>
                <code className="text-[10px] text-accent font-mono leading-relaxed break-all">
                  {message.data.sql_query}
                </code>
              </div>
            )}
          </div>
        )}

        {/* Message bubble */}
        <div
          className={cn(
            'rounded-2xl px-4 py-3 text-sm',
            isUser
              ? 'bg-accent/10 border border-accent/20 text-text ml-auto'
              : 'glass border border-border text-text',
          )}
        >
          {message.isStreaming && !message.content ? (
            <div className="streaming-dots py-1">
              <span /><span /><span />
            </div>
          ) : (
            <div className={cn('flex-1 space-y-2 min-w-0')}>
              <AIResponse text={message.content} className="text-sm" />
              
              {message.isStreaming && message.content && (
                <div className="typing-cursor h-1 mt-1 bg-accent/50 w-2" />
              )}

              {!message.isStreaming && message.content === '⚠️ The AI model is currently unavailable or experienced an error. Please try again.' && isLast && onRetry && (
                <button
                  onClick={onRetry}
                  className="mt-3 flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-accent text-surface rounded-lg hover:opacity-90 transition-opacity"
                >
                  <RefreshCw className="w-3 h-3" /> Retry
                </button>
              )}
            </div>
          )}
        </div>

        <p className="text-[10px] text-slate-600 mt-1 px-1">
          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </p>
      </div>
    </motion.div>
  )
}


interface ChatMessagesProps {
  messages: Message[]
  onRetry?: () => void
}

export function ChatMessages({ messages, onRetry }: ChatMessagesProps) {
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-5">
      <AnimatePresence initial={false}>
        {messages.map((m, i) => (
          <MessageBubble key={m.id} message={m} onRetry={onRetry} isLast={i === messages.length - 1} />
        ))}
      </AnimatePresence>
      <div ref={bottomRef} />
    </div>
  )
}
