'use client'

import React, { createContext, useContext, useState, useRef, useCallback, ReactNode } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { streamChat, type ChatMessage, type StreamChunk, type UseCase, type DataPoint, type ChartData, type MapMarker } from '@/lib/api'

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  data?: {
    metrics?: DataPoint[]
    chart?: ChartData
    map_markers?: MapMarker[]
    sql_query?: string
    data_source?: string
  }
  isStreaming?: boolean
}

type ChatState = Record<string, Message[]>

interface ChatContextType {
  messagesByUseCase: ChatState
  isLoading: boolean
  sendMessage: (useCase: string, content: string, language?: string) => Promise<void>
  stopStreaming: () => void
  clearMessages: (useCase: string) => void
  getSessionId: (useCase: string) => string
}

const ChatContext = createContext<ChatContextType | undefined>(undefined)

export function ChatProvider({ children }: { children: ReactNode }) {
  const [messagesByUseCase, setMessagesByUseCase] = useState<ChatState>({})
  const [isLoading, setIsLoading] = useState(false)
  const [sessionIds] = useState<Record<string, string>>({})
  const abortRef = useRef<AbortController | null>(null)

  const getSessionId = useCallback((useCase: string) => {
    if (!sessionIds[useCase]) {
      sessionIds[useCase] = uuidv4()
    }
    return sessionIds[useCase]
  }, [sessionIds])

  const sendMessage = useCallback(async (useCase: string, content: string, language = 'en') => {
    if (!content.trim() || isLoading) return

    const ucStr = useCase || 'default'

    // Add user message
    const userMsg: Message = {
      id: uuidv4(),
      role: 'user',
      content,
      timestamp: new Date(),
    }
    
    setMessagesByUseCase((prev) => ({
      ...prev,
      [ucStr]: [...(prev[ucStr] || []), userMsg],
    }))

    // Add streaming assistant placeholder
    const assistantId = uuidv4()
    const assistantMsg: Message = {
      id: assistantId,
      role: 'assistant',
      content: '',
      timestamp: new Date(),
      isStreaming: true,
    }
    
    setMessagesByUseCase((prev) => ({
      ...prev,
      [ucStr]: [...(prev[ucStr] || []), assistantMsg],
    }))
    
    setIsLoading(true)

    // Build history for API
    const history: ChatMessage[] = (messagesByUseCase[ucStr] || [])
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content }))

    abortRef.current = new AbortController()

    try {
      await streamChat(
        {
          message: content,
          session_id: getSessionId(ucStr),
          use_case: useCase as UseCase,
          language: language as 'en' | 'hi' | 'id' | 'ja',
          history,
          include_data: true,
          include_map: false,
        },
        (chunk) => {
          setMessagesByUseCase((prev) => {
            const msgs = prev[ucStr] || []
            return {
              ...prev,
              [ucStr]: msgs.map((m) => {
                if (m.id !== assistantId) return m
                
                if (chunk.type === 'data' && chunk.data) {
                  return { ...m, data: chunk.data }
                } else if (chunk.type === 'text') {
                  return { ...m, content: m.content + chunk.content }
                } else if (chunk.type === 'done') {
                  return { ...m, isStreaming: false }
                }
                return m
              })
            }
          })
        },
        abortRef.current.signal,
      )
    } catch (err: unknown) {
      if (err instanceof Error && err.name !== 'AbortError') {
        setMessagesByUseCase((prev) => {
          const msgs = prev[ucStr] || []
          return {
            ...prev,
            [ucStr]: msgs.map((m) => m.id === assistantId ? { ...m, content: '⚠️ Connection error. Please check that the backend is running and try again.', isStreaming: false } : m)
          }
        })
      }
    } finally {
      setIsLoading(false)
    }
  }, [messagesByUseCase, isLoading, getSessionId])

  const stopStreaming = useCallback(() => {
    abortRef.current?.abort()
    setIsLoading(false)
    setMessagesByUseCase((prev) => {
      const next = { ...prev }
      for (const key in next) {
        next[key] = next[key].map((m) => m.isStreaming ? { ...m, isStreaming: false } : m)
      }
      return next
    })
  }, [])

  const clearMessages = useCallback((useCase: string) => {
    const ucStr = useCase || 'default'
    setMessagesByUseCase((prev) => ({
      ...prev,
      [ucStr]: []
    }))
  }, [])

  return (
    <ChatContext.Provider value={{ messagesByUseCase, isLoading, sendMessage, stopStreaming, clearMessages, getSessionId }}>
      {children}
    </ChatContext.Provider>
  )
}

export function useChatContext() {
  const context = useContext(ChatContext)
  if (context === undefined) {
    throw new Error('useChatContext must be used within a ChatProvider')
  }
  return context
}
