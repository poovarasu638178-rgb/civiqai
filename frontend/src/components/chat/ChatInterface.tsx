'use client'

import { useState, useRef, KeyboardEvent } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Send, Square, Sparkles, RefreshCw } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ChatMessages } from './MessageBubble'
import { useChat } from '@/hooks/useChat'
import type { UseCase } from '@/lib/api'

const SUGGESTED_QUERIES: Record<string, string[]> = {
  disaster_response: [
    'What are the current flood risk levels in Southeast Asia?',
    'Show me storm activity trends for the past 30 days',
    'Which cities are most at risk for natural disasters this month?',
  ],
  healthcare: [
    'Analyze COVID-19 trends in South Asia this month',
    'Which regions have the lowest vaccination coverage?',
    'What is the hospital capacity situation in major cities?',
  ],
  environment: [
    'Show me the worst air quality cities globally',
    'What are the PM2.5 trends in Delhi over the past year?',
    'Identify regions with dangerous pollution levels',
  ],
  energy: [
    'Which regions face grid overload risk this week?',
    'Show me renewable energy adoption trends',
    'Identify opportunities to reduce peak grid load',
  ],
  default: [
    'Give me an intelligence briefing on global risk factors',
    'What data-driven actions should policymakers take today?',
    'Analyze the most critical community challenges this month',
  ],
}

interface ChatInterfaceProps {
  useCase?: UseCase
  language?: string
  className?: string
  compact?: boolean
}

export default function ChatInterface({
  useCase,
  language = 'en',
  className,
  compact = false,
}: ChatInterfaceProps) {
  const [input, setInput] = useState('')
  const { messages, isLoading, sendMessage, stopStreaming, clearMessages } = useChat(useCase)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const suggestions = SUGGESTED_QUERIES[useCase || 'default'] || SUGGESTED_QUERIES.default

  const handleSend = async () => {
    const text = input.trim()
    if (!text || isLoading) return
    setInput('')
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
    await sendMessage(text, language)
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value)
    const ta = e.target
    ta.style.height = 'auto'
    ta.style.height = `${Math.min(ta.scrollHeight, 120)}px`
  }

  return (
    <div className={cn('flex flex-col glass rounded-2xl border border-border overflow-hidden', compact ? 'h-[500px]' : 'h-full', className)}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-accent flex items-center justify-center">
            <Sparkles className="w-3 h-3 text-surface" />
          </div>
          <span className="text-xs font-semibold text-text">CiviqAI Assistant</span>
          <div className="flex items-center gap-1 text-[10px] text-success">
            <div className="status-dot online w-1.5 h-1.5" />
            <span>Gemini 2.0 Flash</span>
          </div>
        </div>
        {messages.length > 0 && (
          <button
            onClick={clearMessages}
            className="text-muted hover:text-muted transition-colors"
            title="Clear conversation"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Messages or welcome */}
      {messages.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 gap-4">
          <div className="w-12 h-12 rounded-2xl bg-surface-2 border border-border flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-accent" />
          </div>
          <div className="text-center">
            <h3 className="text-sm font-semibold text-text mb-1">Ask CiviqAI anything</h3>
            <p className="text-xs text-muted">Powered by Gemini 1.5 Flash + BigQuery public datasets</p>
          </div>

          {/* Suggestions */}
          <div className="w-full space-y-1.5">
            {suggestions.map((s) => (
              <button
                key={s}
                onClick={() => { setInput(s); textareaRef.current?.focus() }}
                className="w-full text-left text-xs glass rounded-xl px-3 py-2.5 text-muted hover:text-text hover:border-text border border-border transition-all"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <ChatMessages 
          messages={messages} 
          onRetry={() => {
            const lastUserMsg = [...messages].reverse().find(m => m.role === 'user');
            if (lastUserMsg) sendMessage(lastUserMsg.content, language);
          }}
        />
      )}

      {/* Input */}
      <div className="p-3 border-t border-border">
        <div className="flex items-end gap-2 glass rounded-xl border border-border p-2 focus-within:border-accent transition-colors">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={handleTextareaChange}
            onKeyDown={handleKeyDown}
            placeholder="Ask about disasters, health, environment, energy..."
            className="flex-1 bg-transparent text-sm text-text placeholder-slate-600 resize-none outline-none min-h-[36px] max-h-[120px] py-1 px-1"
            rows={1}
            disabled={isLoading}
          />
          <div className="flex gap-1.5 flex-shrink-0">
            {isLoading && (
              <button
                onClick={stopStreaming}
                className="w-8 h-8 rounded-lg bg-critical/10 border border-critical/20 flex items-center justify-center text-critical hover:bg-critical/20 transition-colors"
                title="Stop"
              >
                <Square className="w-3 h-3 fill-current" />
              </button>
            )}
            <button
              onClick={handleSend}
              disabled={!input.trim() || isLoading}
              className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center text-surface disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-90 transition-all"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <p className="text-[10px] text-slate-600 mt-1.5 px-1">
          Press Enter to send · Shift+Enter for new line
        </p>
      </div>
    </div>
  )
}
