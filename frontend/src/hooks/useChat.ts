'use client'

import { useCallback } from 'react'
import { useChatContext, type Message } from '@/context/ChatContext'
import type { UseCase } from '@/lib/api'

export type { Message }

export function useChat(useCase?: UseCase) {
  const { messagesByUseCase, isLoading, sendMessage, stopStreaming, clearMessages, getSessionId } = useChatContext()
  
  const ucStr = useCase || 'default'
  const messages = messagesByUseCase[ucStr] || []
  const sessionId = getSessionId(ucStr)

  const send = useCallback((content: string, language = 'en') => {
    return sendMessage(ucStr, content, language)
  }, [sendMessage, ucStr])

  const clear = useCallback(() => {
    clearMessages(ucStr)
  }, [clearMessages, ucStr])

  return { 
    messages, 
    isLoading, 
    sendMessage: send, 
    stopStreaming, 
    clearMessages: clear, 
    sessionId 
  }
}
