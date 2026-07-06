'use client'

import { useState, useEffect } from 'react'
import Sidebar from '@/components/layout/Sidebar'
import Navbar from '@/components/layout/Navbar'
import { insightsApi, downloadPDF, type InsightReport, type UseCase } from '@/lib/api'
import { USE_CASE_META } from '@/lib/utils'
import { FileText, Download, Sparkles, AlertCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { ChartRenderer } from '@/components/charts/Charts'
import AIResponse from '@/components/AIResponse'

export default function InsightsPage() {
  const [activeUseCase, setActiveUseCase] = useState<UseCase>('disaster_response')
  const [report, setReport] = useState<InsightReport | null>(null)
  const [loading, setLoading] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [progressMsg, setProgressMsg] = useState('Initializing...')

  const fetchReport = async (uc: UseCase) => {
    setLoading(true)
    setReport(null)
    setProgressMsg('Initializing...')
    try {
      await insightsApi.generateStream(
        {
          use_case: uc,
          region: 'Global',
          time_range: 'last_30_days',
          language: 'en',
        },
        (msg) => setProgressMsg(msg),
        (data) => {
          setReport(data)
          setLoading(false)
        },
        (err) => {
          toast.error('Failed to generate intelligence report.')
          setLoading(false)
        }
      )
    } catch (err) {
      toast.error('Failed to generate intelligence report.')
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchReport(activeUseCase)
  }, [activeUseCase])

  const handleDownload = async () => {
    setExporting(true)
    try {
      await downloadPDF(activeUseCase)
      toast.success('Report PDF downloaded successfully.')
    } catch (err) {
      toast.error('Failed to export PDF.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar
        activeUseCase={activeUseCase}
        onUseCaseChange={(id) => setActiveUseCase(id as UseCase)}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Navbar
          title="Community Intelligence Insights"
          subtitle="AI-synthesized analysis reports & strategic briefings"
        />

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Header Action Row */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-border pb-4">
            <div>
              <h2 className="text-xl font-bold text-text flex items-center gap-2">
                <FileText className="w-5 h-5 text-accent" />
                {report ? report.title : 'Generating Intelligence Briefing...'}
              </h2>
              <p className="text-xs text-muted mt-1">
                Use Case:{' '}
                <span className="text-muted">
                  {USE_CASE_META[activeUseCase]?.name}
                </span>
              </p>
            </div>

            <button
              onClick={handleDownload}
              disabled={loading || exporting || !report}
              className="btn-primary text-xs"
            >
              <Download className="w-4 h-4" />
              {exporting ? 'Generating PDF...' : 'Download PDF Report'}
            </button>
          </div>

          {loading ? (
            <div className="h-[400px] flex flex-col items-center justify-center gap-3">
              <div className="streaming-dots">
                <span />
                <span />
                <span />
              </div>
              <p className="text-xs text-muted animate-pulse">
                {progressMsg}
              </p>
            </div>
          ) : (
            report && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Side: Summary & Sections */}
                <div className="lg:col-span-2 space-y-6">
                  {/* Executive Summary */}
                  <div className="glass rounded-2xl p-6 border border-border">
                    <h3 className="text-sm font-semibold text-text mb-3 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-accent" />
                      Executive Summary
                    </h3>
                    <AIResponse text={report.executive_summary} />
                  </div>

                  {/* Dynamic Sections */}
                  {report.sections.map((section, idx) => (
                    <div
                      key={idx}
                      className="glass rounded-2xl p-6 border border-border space-y-4"
                    >
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-semibold text-text">
                          {section.title}
                        </h4>
                        {section.severity && (
                          <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border bg-white/5 border-border text-muted">
                            {section.severity}
                          </span>
                        )}
                      </div>
                      <AIResponse text={section.content} />

                      {section.chart && (
                        <div className="glass rounded-xl p-4 border border-border mt-4">
                          <ChartRenderer data={section.chart} height={200} />
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Right Side: Metadata, Recommendations, Sources */}
                <div className="space-y-6">
                  {/* Confidence Score Card */}
                  <div className="glass rounded-2xl p-6 border border-border text-center space-y-2">
                    <div className="text-[10px] uppercase font-bold text-muted tracking-wider">
                      Analysis Confidence
                    </div>
                    <div className="text-4xl font-black  text-accent">
                      {(report.confidence_score * 100).toFixed(0)}%
                    </div>
                    <p className="text-[10px] text-muted leading-relaxed">
                      Cross-referenced against verified government agencies and open-source datasets.
                    </p>
                  </div>

                  {/* Strategic Recommendations */}
                  <div className="glass rounded-2xl p-6 border border-border space-y-4">
                    <h4 className="text-xs font-bold text-muted uppercase tracking-wider">
                      Strategic Interventions
                    </h4>
                    <div className="space-y-3">
                      {report.recommendations.map((rec, idx) => (
                        <div key={idx} className="flex gap-2.5 items-start text-xs">
                          <span className="w-5 h-5 rounded-full bg-accent/10 text-accent flex items-center justify-center text-[10px] font-bold flex-shrink-0">
                            {idx + 1}
                          </span>
                          <span className="text-muted leading-relaxed">{rec}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Connected Data Sources */}
                  <div className="glass rounded-2xl p-5 border border-border space-y-3">
                    <h4 className="text-xs font-bold text-muted uppercase tracking-wider">
                      Connected Datasets
                    </h4>
                    <div className="space-y-2">
                      {report.data_sources.map((src) => (
                        <div
                          key={src}
                          className="flex items-center justify-between text-xs border-b border-border pb-2 last:border-0 last:pb-0"
                        >
                          <span className="text-muted">{src}</span>
                          <span className="text-[9px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-medium">
                            VERIFIED
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  )
}
