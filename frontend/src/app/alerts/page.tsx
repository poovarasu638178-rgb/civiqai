'use client'

import { useState, useEffect } from 'react'
import Sidebar from '@/components/layout/Sidebar'
import Navbar from '@/components/layout/Navbar'
import { alertsApi, type AlertRule, type AlertEvent, type UseCase } from '@/lib/api'
import AlertCard from '@/components/cards/AlertCard'
import { Bell, Shield, ShieldAlert, Plus, Power, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'

export default function AlertsPage() {
  const [activeUseCase, setActiveUseCase] = useState<UseCase>('disaster_response')
  const [rules, setRules] = useState<AlertRule[]>([])
  const [events, setEvents] = useState<AlertEvent[]>([])
  const [summary, setSummary] = useState<{
    total_rules: number
    total_events: number
    unacknowledged: number
    by_severity: Record<string, number>
  } | null>(null)

  // Form State
  const [name, setName] = useState('')
  const [metric, setMetric] = useState('')
  const [operator, setOperator] = useState<'gt' | 'lt' | 'gte' | 'lte' | 'eq'>('gt')
  const [threshold, setThreshold] = useState('')
  const [severity, setSeverity] = useState<'low' | 'medium' | 'high' | 'critical'>('medium')
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)

  const loadAlertsData = async () => {
    try {
      const [rulesList, eventsList, alertSummary] = await Promise.all([
        alertsApi.getRules(),
        alertsApi.getEvents(),
        alertsApi.getSummary(),
      ])
      setRules(rulesList)
      setEvents(eventsList)
      setSummary(alertSummary)
    } catch (err) {
      toast.error('Failed to load alert rules & triggered logs.')
    }
  }

  useEffect(() => {
    loadAlertsData()
  }, [])

  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !metric || !threshold) {
      toast.error('Please fill out all required fields.')
      return
    }
    setLoading(true)
    try {
      await alertsApi.createRule({
        name,
        use_case: activeUseCase,
        metric,
        operator,
        threshold: parseFloat(threshold),
        severity,
        notify_email: email || undefined,
        active: true,
      })
      toast.success('Alert threshold rule registered.')
      setName('')
      setMetric('')
      setThreshold('')
      setEmail('')
      loadAlertsData()
    } catch (err) {
      toast.error('Failed to register alert rule.')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteRule = async (id: string) => {
    try {
      await alertsApi.deleteRule(id)
      toast.success('Alert rule deleted.')
      loadAlertsData()
    } catch (err) {
      toast.error('Failed to delete alert rule.')
    }
  }

  const handleAcknowledge = async (id: string) => {
    try {
      await alertsApi.acknowledgeEvent(id)
      toast.success('Alert event acknowledged.')
      loadAlertsData()
    } catch (err) {
      toast.error('Failed to acknowledge alert.')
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
          title="Threshold Alert System"
          subtitle="Configure real-time monitoring and warning threshold parameters"
        />

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Summary Panel */}
          {summary && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="glass rounded-2xl p-4 border border-border space-y-1">
                <span className="text-[10px] text-muted uppercase tracking-wider font-semibold">Active Rules</span>
                <p className="text-2xl font-black text-text">{summary.total_rules}</p>
              </div>
              <div className="glass rounded-2xl p-4 border border-border space-y-1">
                <span className="text-[10px] text-muted uppercase tracking-wider font-semibold">Unresolved Events</span>
                <p className="text-2xl font-black text-critical">{summary.unacknowledged}</p>
              </div>
              <div className="glass rounded-2xl p-4 border border-border space-y-1">
                <span className="text-[10px] text-muted uppercase tracking-wider font-semibold">Critical Threat</span>
                <p className="text-2xl font-black text-critical">{summary.by_severity.critical || 0}</p>
              </div>
              <div className="glass rounded-2xl p-4 border border-border space-y-1">
                <span className="text-[10px] text-muted uppercase tracking-wider font-semibold">High Threat</span>
                <p className="text-2xl font-black text-warning">{summary.by_severity.high || 0}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Left: Create Rule Form & Rules List */}
            <div className="lg:col-span-1 space-y-6">
              {/* Form */}
              <form onSubmit={handleCreateRule} className="glass rounded-2xl p-5 border border-border space-y-3">
                <h3 className="text-xs font-bold text-muted uppercase tracking-wider flex items-center gap-1.5">
                  <Plus className="w-4 h-4 text-accent" />
                  Define Monitoring Rule
                </h3>

                <div className="space-y-1">
                  <label className="text-[10px] text-muted">Rule Name</label>
                  <input
                    type="text"
                    placeholder="e.g., Extreme AQI Delhi"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="input-dark text-xs"
                    disabled={loading}
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-muted">Metric Key</label>
                  <input
                    type="text"
                    placeholder="e.g., pm25"
                    value={metric}
                    onChange={(e) => setMetric(e.target.value)}
                    className="input-dark text-xs"
                    disabled={loading}
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] text-muted">Operator</label>
                    <select
                      value={operator}
                      onChange={(e) => setOperator(e.target.value as any)}
                      className="input-dark text-xs bg-surface-2"
                    >
                      <option value="gt">Greater Than</option>
                      <option value="lt">Less Than</option>
                      <option value="gte">GTE</option>
                      <option value="lte">LTE</option>
                      <option value="eq">Equal</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-muted">Threshold</label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="150"
                      value={threshold}
                      onChange={(e) => setThreshold(e.target.value)}
                      className="input-dark text-xs"
                      disabled={loading}
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] text-muted">Severity</label>
                    <select
                      value={severity}
                      onChange={(e) => setSeverity(e.target.value as any)}
                      className="input-dark text-xs bg-surface-2"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="critical">Critical</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-muted">Notification Email</label>
                    <input
                      type="email"
                      placeholder="alerts@civiq.ai"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="input-dark text-xs"
                      disabled={loading}
                    />
                  </div>
                </div>

                <button type="submit" disabled={loading} className="btn-primary text-xs w-full justify-center">
                  Register Rule
                </button>
              </form>

              {/* Rules List */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-muted uppercase tracking-wider">
                  Registered Monitor Rules
                </h4>
                <div className="space-y-2">
                  {rules.map((rule) => (
                    <div
                      key={rule.id}
                      className="glass rounded-xl p-3 border border-border flex items-center justify-between text-xs"
                    >
                      <div>
                        <p className="font-semibold text-text">{rule.name}</p>
                        <p className="text-[10px] text-muted">
                          {rule.metric} {rule.operator} {rule.threshold} ({rule.severity})
                        </p>
                      </div>
                      <button
                        onClick={() => rule.id && handleDeleteRule(rule.id)}
                        className="text-critical/70 hover:text-critical transition-colors p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Triggered Log events */}
            <div className="lg:col-span-2 space-y-4">
              <h4 className="text-xs font-bold text-muted uppercase tracking-wider flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-critical" />
                Triggered Alert Logs
              </h4>

              <div className="space-y-3">
                {events.map((event) => (
                  <AlertCard
                    key={event.id}
                    event={event}
                    onAcknowledge={handleAcknowledge}
                  />
                ))}
                {events.length === 0 && (
                  <div className="h-[200px] flex flex-col items-center justify-center text-muted border border-dashed border-border rounded-2xl">
                    <Shield className="w-8 h-8 opacity-40 mb-1" />
                    <p className="text-xs">No active alert logs triggered in this period.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
