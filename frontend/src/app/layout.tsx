import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Toaster } from 'react-hot-toast'
import { ChatProvider } from '@/context/ChatContext'
import { UIProvider } from '@/context/UIContext'
import { ThemeProvider } from '@/context/ThemeContext'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

export const metadata: Metadata = {
  title: 'CiviqAI — Community Decision Intelligence Platform',
  description: 'AI-powered platform for community decision-making. Analyze disaster response, healthcare, energy, and more using BigQuery public datasets and Google Gemini AI.',
  keywords: ['AI', 'community intelligence', 'disaster response', 'public data', 'BigQuery', 'Gemini'],
  authors: [{ name: 'CiviqAI Team' }],
  openGraph: {
    title: 'CiviqAI',
    description: 'AI-Powered Community Decision Intelligence Platform',
    type: 'website',
    siteName: 'CiviqAI',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CiviqAI',
    description: 'AI-Powered Community Decision Intelligence Platform',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans bg-background text-text antialiased`}>
        <div className="animated-bg" />
        <div className="relative z-10">
          <ThemeProvider>
            <UIProvider>
              <ChatProvider>
                {children}
              </ChatProvider>
            </UIProvider>
          </ThemeProvider>
        </div>
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: '#1a1a1a',
              color: '#f1f5f9',
              border: '1px solid #2a2a2a',
              borderRadius: '8px',
              fontSize: '0.875rem',
            },
            success: {
              iconTheme: { primary: '#10b981', secondary: '#fff' },
            },
            error: {
              iconTheme: { primary: '#ef4444', secondary: '#fff' },
            },
          }}
        />
      </body>
    </html>
  )
}
