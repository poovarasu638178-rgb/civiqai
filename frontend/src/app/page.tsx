import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import HeroSection from '@/components/landing/HeroSection'
import UseCasesGrid from '@/components/landing/UseCasesGrid'
import ThemeToggle from '@/components/ThemeToggle'
import { ArrowRight, Brain, Database, Zap, BarChart3 } from 'lucide-react'

export const metadata: Metadata = {
  title: 'CiviqAI — AI-Powered Community Decision Intelligence',
  description: 'Transform public data into life-saving insights. Disaster response, healthcare, energy, environment and more — powered by Gemini AI and BigQuery.',
}

const FEATURES = [
  {
    icon: Brain,
    title: '5 Specialized AI Agents',
    description: 'Orchestrator, Data, Analysis, Insight, and Recommendation agents working in concert.',
    color: 'text-accent',
    bg: 'bg-surface-2',
  },
  {
    icon: Database,
    title: 'BigQuery Public Datasets',
    description: '6 connected datasets with 1B+ real data points updated continuously.',
    color: 'text-accent',
    bg: 'bg-surface-2',
  },
  {
    icon: Zap,
    title: 'Real-time AI Streaming',
    description: 'Watch insights generate live with Server-Sent Events and Gemini streaming.',
    color: 'text-accent',
    bg: 'bg-surface-2',
  },
  {
    icon: BarChart3,
    title: 'Interactive Visualizations',
    description: 'Animated charts, interactive maps, and downloadable PDF reports.',
    color: 'text-accent',
    bg: 'bg-surface-2',
  },
]

export default function LandingPage() {
  return (
    <main className="min-h-screen">
      {/* Top navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-border">
        <div className="max-w-7xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-white/5 overflow-hidden">
              <Image src="/logo.png" alt="CiviqAI Logo" width={28} height={28} className="object-contain w-full h-full" />
            </div>
            <span className="font-bold text-text">CiviqAI</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/insights">
              <button className="btn-ghost text-xs px-4 py-1.5">Insights</button>
            </Link>
            <ThemeToggle />
            <Link href="/dashboard">
              <button className="btn-primary text-xs px-5 py-1.5">
                Launch App <ArrowRight className="w-3 h-3" />
              </button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <div className="pt-14">
        <HeroSection />
      </div>

      {/* Features row */}
      <section className="py-16 px-6">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {FEATURES.map((f, i) => (
            <div key={f.title} className="glass rounded-2xl p-5 border border-border">
              <div className={`w-10 h-10 rounded-xl ${f.bg} flex items-center justify-center mb-4`}>
                <f.icon className={`w-5 h-5 ${f.color}`} />
              </div>
              <h3 className="text-sm font-bold text-text mb-2">{f.title}</h3>
              <p className="text-xs text-muted leading-relaxed">{f.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Use Cases */}
      <UseCasesGrid />

      {/* CTA Banner */}
      <section className="py-20 px-6 text-center">
        <div className="max-w-2xl mx-auto glass rounded-3xl p-10 border border-border relative overflow-hidden">
          <div className="absolute inset-0 bg-surface-2 pointer-events-none" />
          <div className="relative">
            <h2 className="text-3xl font-black text-text mb-4">
              Ready to transform your <span className="text-accent">community data</span>?
            </h2>
            <p className="text-muted mb-8 text-sm">
              Start asking questions in plain English and get AI-powered insights backed by real public data.
            </p>
            <Link href="/dashboard">
              <button className="btn-primary text-base px-10 py-3">
                Get Started Free <ArrowRight className="w-4 h-4" />
              </button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Image src="/logo.png" alt="CiviqAI Logo" width={16} height={16} className="object-contain" />
            <span className="text-sm font-bold text-text">CiviqAI</span>
            <span className="text-xs text-slate-600">Community Decision Intelligence</span>
          </div>
          <p className="text-xs text-slate-600">
            Powered by Google Gemini 2.0 Flash · BigQuery Public Datasets · Built for communities worldwide
          </p>
        </div>
      </footer>
    </main>
  )
}
