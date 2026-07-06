'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowRight, Sparkles, Globe, Zap } from 'lucide-react'

const STATS = [
  { value: '6', label: 'BQ Datasets', suffix: '+' },
  { value: '8', label: 'Use Cases', suffix: '' },
  { value: '1B', label: 'Data Points', suffix: '+' },
  { value: '5', label: 'AI Agents', suffix: '' },
]

export default function HeroSection() {
  return (
    <section className="relative min-h-[90vh] flex flex-col items-center justify-center px-6 py-20 text-center overflow-hidden">
      {/* Background glow */}
      {/* Remove large blue gradient as per light theme */}

      {/* Badge */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="flex items-center gap-2 px-4 py-2 rounded-full glass border border-accent/20 mb-8"
      >
        <Sparkles className="w-3.5 h-3.5 text-accent" />
        <span className="text-xs font-semibold text-accent">Powered by Gemini 1.5 Flash + BigQuery</span>
      </motion.div>

      {/* Headline */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, delay: 0.1 }}
        className="mb-6"
      >
        <h1 className="text-5xl md:text-7xl font-black leading-tight mb-4">
          <span className="text-text">Community</span>{' '}
          <span className="text-accent">Decision</span>
          <br />
          <span className="text-text">Intelligence</span>
        </h1>
        <p className="text-lg md:text-xl text-muted max-w-2xl mx-auto leading-relaxed">
          CiviqAI transforms public data into life-saving insights using AI agents.
          From disaster response to education — real-time intelligence for every community.
        </p>
      </motion.div>

      {/* CTAs */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.3 }}
        className="flex flex-wrap items-center justify-center gap-4 mb-16"
      >
        <Link href="/dashboard">
          <button className="btn-primary text-base px-8 py-3">
            Launch Dashboard
            <ArrowRight className="w-4 h-4" />
          </button>
        </Link>
        <Link href="/insights">
          <button className="btn-ghost text-base px-8 py-3">
            View AI Insights
          </button>
        </Link>
      </motion.div>

      {/* Stats */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8, delay: 0.5 }}
        className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-2xl w-full"
      >
        {STATS.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.6 + i * 0.1, duration: 0.4 }}
            className="glass rounded-2xl p-4 text-center border border-border"
          >
            <div className="text-3xl font-black text-accent mb-1">
              {stat.value}{stat.suffix}
            </div>
            <div className="text-xs text-muted">{stat.label}</div>
          </motion.div>
        ))}
      </motion.div>

      {/* Floating orbs */}
      <motion.div
        animate={{ y: [-10, 10, -10], rotate: [0, 5, 0] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-1/4 left-[10%] w-16 h-16 rounded-2xl glass border border-accent/10 flex items-center justify-center opacity-40"
      >
        <Globe className="w-6 h-6 text-accent" />
      </motion.div>
      <motion.div
        animate={{ y: [10, -10, 10], rotate: [0, -5, 0] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
        className="absolute top-1/3 right-[8%] w-12 h-12 rounded-2xl glass border border-accent/10 flex items-center justify-center opacity-40"
      >
        <Zap className="w-5 h-5 text-accent" />
      </motion.div>
    </section>
  )
}
