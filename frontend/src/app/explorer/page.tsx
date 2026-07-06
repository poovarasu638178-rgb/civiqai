'use client'

import { useState, useEffect } from 'react'
import Sidebar from '@/components/layout/Sidebar'
import Navbar from '@/components/layout/Navbar'
import { dataApi, type UseCase } from '@/lib/api'
import { Database, Search, Cpu, Terminal, Play, CheckCircle } from 'lucide-react'
import toast from 'react-hot-toast'

interface ConnectedDataset {
  id: string
  name: string
  use_cases: string[]
  rows: string
  updated: string
}

export default function ExplorerPage() {
  const [activeUseCase, setActiveUseCase] = useState<UseCase>('disaster_response')
  const [datasets, setDatasets] = useState<ConnectedDataset[]>([])
  const [loading, setLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [queryResult, setQueryResult] = useState<{
    sql: string
    rows: Record<string, any>[]
    columns: string[]
    execution_time_ms: number
    data_source: string
  } | null>(null)

  useEffect(() => {
    const fetchDatasets = async () => {
      try {
        const res = await dataApi.listDatasets()
        setDatasets(res.datasets as ConnectedDataset[])
      } catch (err) {
        toast.error('Failed to list public datasets.')
      }
    }
    fetchDatasets()
  }, [])

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      toast.error('Please enter a natural language search query.')
      return
    }
    setLoading(true)
    try {
      const res = await dataApi.query({
        natural_language: searchQuery,
        use_case: activeUseCase,
        max_rows: 50,
      })
      setQueryResult(res)
      toast.success('Query executed successfully.')
    } catch (err) {
      toast.error('Failed to translate and execute search.')
    } finally {
      setLoading(false)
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
          title="Data Explorer"
          subtitle="Explore community public datasets directly using natural language queries"
        />

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Query Bar */}
          <div className="glass rounded-2xl p-5 border border-border space-y-3">
            <h3 className="text-sm font-semibold text-text flex items-center gap-1.5">
              <Search className="w-4 h-4 text-accent" />
              Ask the Data Agent Anything
            </h3>
            <p className="text-xs text-muted">
              The Data Agent converts your natural language query into optimized BigQuery SQL, executes it, and returns the result structure.
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                placeholder="e.g., Show me PM2.5 levels in Delhi above 120 from last month..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="input-dark flex-1"
                disabled={loading}
              />
              <button
                onClick={handleSearch}
                disabled={loading}
                className="btn-primary text-xs justify-center sm:justify-start"
              >
                <Cpu className="w-4 h-4" />
                Query BQ
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Datasets Sidebar */}
            <div className="lg:col-span-1 space-y-4">
              <div className="flex items-center gap-2 border-b border-border pb-2">
                <Database className="w-4 h-4 text-muted" />
                <span className="text-xs font-bold text-muted uppercase tracking-wider">
                  Connected BigQuery Datasets
                </span>
              </div>

              <div className="space-y-3">
                {datasets.map((ds) => (
                  <div
                    key={ds.id}
                    className="glass rounded-xl p-4 border border-border space-y-2 hover:border-border transition-colors"
                  >
                    <div>
                      <h4 className="text-xs font-semibold text-text">{ds.name}</h4>
                      <p className="text-[10px] text-muted truncate" title={ds.id}>
                        {ds.id}
                      </p>
                    </div>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-muted">Rows: {ds.rows}</span>
                      <span className="text-muted">Update: {ds.updated}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Results Window */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center gap-2 border-b border-border pb-2">
                <Terminal className="w-4 h-4 text-muted" />
                <span className="text-xs font-bold text-muted uppercase tracking-wider">
                  Query Results
                </span>
              </div>

              {loading ? (
                <div className="h-[250px] flex flex-col items-center justify-center gap-2">
                  <div className="streaming-dots">
                    <span />
                    <span />
                    <span />
                  </div>
                  <p className="text-xs text-muted">
                    Translating intent & executing BigQuery Query...
                  </p>
                </div>
              ) : queryResult ? (
                <div className="space-y-4">
                  {/* Generated SQL info */}
                  <div className="glass rounded-xl p-4 border border-border space-y-2">
                    <div className="flex items-center justify-between text-[10px]">
                      <span className="text-muted">SOURCE: {queryResult.data_source}</span>
                      <span className="text-muted">
                        TIME: {queryResult.execution_time_ms.toFixed(0)}ms
                      </span>
                    </div>
                    <pre className="text-[11px] font-mono text-accent whitespace-pre-wrap bg-surface p-3 rounded-lg border border-border overflow-x-auto leading-relaxed">
                      {queryResult.sql}
                    </pre>
                  </div>

                  {/* Results Table */}
                  <div className="glass rounded-xl border border-border overflow-hidden">
                    <div className="overflow-x-auto max-h-[300px]">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-white/5 border-b border-border text-[10px] text-muted font-bold uppercase tracking-wider">
                            {queryResult.columns.map((col) => (
                              <th key={col} className="p-3">
                                {col.replace('_', ' ')}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5 text-xs text-muted">
                          {queryResult.rows.map((row, rIdx) => (
                            <tr key={rIdx} className="hover:bg-white/5 transition-colors">
                              {queryResult.columns.map((col) => (
                                <td key={col} className="p-3 font-mono">
                                  {typeof row[col] === 'number'
                                    ? row[col].toLocaleString()
                                    : String(row[col] ?? '')}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-[250px] flex flex-col items-center justify-center gap-2 text-muted border border-dashed border-border rounded-2xl">
                  <Terminal className="w-8 h-8 opacity-40" />
                  <p className="text-xs">Submit a natural language query to view live records.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
