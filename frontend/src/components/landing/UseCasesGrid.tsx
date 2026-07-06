'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'

const USE_CASES = [
  {
    id: 'disaster_response',
    icon: '🌊',
    name: 'Disaster Response',
    description: 'Real-time flood, typhoon, and earthquake monitoring with AI-powered evacuation routing and resource allocation.',
    tags: ['NOAA Weather', 'GDELT Events', 'Population Data'],
    color: 'var(--accent)',
    border: 'border-border',
  },
  {
    id: 'healthcare',
    icon: '🏥',
    name: 'Healthcare Intelligence',
    description: 'Disease outbreak prediction, hospital capacity management, and vaccination campaign optimization.',
    tags: ['COVID-19 Data', 'World Bank Health', 'WHO'],
    color: 'var(--accent)',
    border: 'border-border',
  },
  {
    id: 'energy',
    icon: '⚡',
    name: 'Energy Optimization',
    description: 'Grid overload prediction, renewable energy integration, and smart utility demand management.',
    tags: ['Grid Analytics', 'Renewables', 'Smart Meters'],
    color: 'var(--accent)',
    border: 'border-border',
  },
  {
    id: 'public_safety',
    icon: '🛡️',
    name: 'Public Safety',
    description: 'AI-powered crime pattern analysis, predictive patrol deployment, and emergency response optimization.',
    tags: ['GDELT Database', 'UNODC', 'City Data'],
    color: 'var(--accent)',
    border: 'border-border',
  },
  {
    id: 'environment',
    icon: '🌱',
    name: 'Environmental Monitoring',
    description: 'Air quality tracking, climate risk assessment, pollution source identification and alert systems.',
    tags: ['OpenAQ', 'NASA EARTHDATA', 'EPA'],
    color: 'var(--accent)',
    border: 'border-border',
  },
  {
    id: 'education',
    icon: '📚',
    name: 'Education Intelligence',
    description: 'Student dropout risk prediction, school performance analytics, and resource allocation guidance.',
    tags: ['World Bank Edu', 'UNESCO', 'MOE Data'],
    color: 'var(--accent)',
    border: 'border-border',
  },
  {
    id: 'urban_mobility',
    icon: '🚦',
    name: 'Urban Mobility',
    description: 'Traffic congestion prediction, public transit optimization, and smart city routing solutions.',
    tags: ['OpenStreetMap', 'GTFS Transit', 'GPS Data'],
    color: 'var(--accent)',
    border: 'border-border',
  },
  {
    id: 'food_security',
    icon: '🌾',
    name: 'Food Security',
    description: 'Crop failure prediction, supply chain vulnerability analysis, and emergency food distribution planning.',
    tags: ['World Bank Agri', 'FAO FAOSTAT', 'Climate Data'],
    color: 'var(--accent)',
    border: 'border-border',
  },
]

export default function UseCasesGrid() {
  return (
    <section className="py-20 px-6 max-w-7xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6 }}
        className="text-center mb-12"
      >
        <h2 className="text-3xl md:text-4xl font-black text-text mb-4">
          8 Global <span className="text-accent">Use Cases</span>
        </h2>
        <p className="text-muted max-w-xl mx-auto">
          CiviqAI covers the most critical community challenges with specialized AI agents
          and real-time BigQuery public data.
        </p>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {USE_CASES.map((uc, i) => (
          <motion.div
            key={uc.id}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.08, duration: 0.5 }}
          >
            <Link href={`/dashboard?useCase=${uc.id}`}>
              <div
                className={`relative glass rounded-2xl p-5 border ${uc.border} glass-hover h-full cursor-pointer group`}
              >
                {/* Icon */}
                <div className="text-3xl mb-3">{uc.icon}</div>

                {/* Content */}
                <h3 className="text-sm font-bold text-text mb-2">{uc.name}</h3>
                <p className="text-xs text-muted leading-relaxed mb-4">{uc.description}</p>

                {/* Tags */}
                <div className="flex flex-wrap gap-1 mb-4">
                  {uc.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-[9px] px-1.5 py-0.5 rounded-full bg-surface-2 text-muted"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                {/* CTA */}
                <div
                  className="flex items-center gap-1 text-xs font-semibold transition-all group-hover:gap-2"
                  style={{ color: uc.color }}
                >
                  Explore <ArrowRight className="w-3 h-3" />
                </div>

                {/* Accent corner glow */}
                <div
                  className="absolute bottom-0 right-0 w-24 h-24 rounded-br-2xl opacity-5 blur-xl"
                  style={{ background: uc.color }}
                />
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  )
}
