'use client'

import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { cn } from '@/lib/utils'

interface AIResponseProps {
  text: string
  className?: string
}

export default function AIResponse({ text, className }: AIResponseProps) {
  return (
    <div
      className={cn(
        'prose prose-sm dark:prose-invert max-w-none break-words',
        'prose-p:leading-relaxed prose-p:mb-4 last:prose-p:mb-0',
        'prose-headings:font-bold prose-headings:text-text prose-headings:mb-3 prose-headings:mt-6',
        'prose-h1:text-lg prose-h2:text-base prose-h3:text-sm',
        'prose-a:text-accent hover:prose-a:underline',
        'prose-ul:list-disc prose-ul:ml-5 prose-ul:mb-4',
        'prose-ol:list-decimal prose-ol:ml-5 prose-ol:mb-4',
        'prose-li:mb-1',
        'prose-strong:text-text prose-strong:font-bold',
        'prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded-md prose-code:bg-surface-2 prose-code:text-accent prose-code:font-mono prose-code:text-[11.5px] prose-code:before:content-none prose-code:after:content-none',
        'prose-pre:bg-surface-2 prose-pre:border prose-pre:border-border prose-pre:p-4 prose-pre:rounded-xl prose-pre:overflow-x-auto prose-pre:mb-4',
        'prose-pre:code:bg-transparent prose-pre:code:p-0 prose-pre:code:text-text prose-pre:code:text-[12px]',
        'prose-blockquote:border-l-4 prose-blockquote:border-accent prose-blockquote:pl-4 prose-blockquote:italic prose-blockquote:text-muted prose-blockquote:mb-4',
        className
      )}
    >
      <ReactMarkdown remarkPlugins={[remarkGfm]}>
        {text}
      </ReactMarkdown>
    </div>
  )
}
