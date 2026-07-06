'use client'

import { useState, useEffect } from 'react'
import Sidebar from '@/components/layout/Sidebar'
import Navbar from '@/components/layout/Navbar'
import { actionsApi, type ActionItem, type UseCase } from '@/lib/api'
import { USE_CASE_META } from '@/lib/utils'
import ActionCard from '@/components/cards/ActionCard'
import { Zap, Play, CheckCircle2, AlertCircle } from 'lucide-react'
import toast from 'react-hot-toast'

export default function ActionsPage() {
  const [activeUseCase, setActiveUseCase] = useState<UseCase>('disaster_response')
  const [actions, setActions] = useState<ActionItem[]>([])
  const [loading, setLoading] = useState(false)
  const [context, setContext] = useState('')

  const fetchActions = async (uc: UseCase) => {
    setLoading(true)
    try {
      const data = await actionsApi.getForUseCase(uc)
      setActions(data)
    } catch (err) {
      toast.error('Failed to load strategic actions.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchActions(activeUseCase)
  }, [activeUseCase])

  const handleCustomRecommend = async () => {
    if (!context.trim()) {
      toast.error('Please describe the context/scenario first.')
      return
    }
    setLoading(true)
    try {
      const data = await actionsApi.recommend({
        use_case: activeUseCase,
        context: context,
        region: 'Global',
        budget_tier: 'medium',
      })
      setActions(data)
      toast.success('Custom strategic recommendations generated.')
    } catch (err) {
      toast.error('Failed to generate customized recommendations.')
    } finally {
      setLoading(false)
    }
  }

  const handleStatusChange = (id: string, newStatus: ActionItem['status']) => {
    setActions((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status: newStatus } : item
      )
    )
    toast.success(`Action status updated to ${newStatus.replace('_', ' ')}.`)
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar
        activeUseCase={activeUseCase}
        onUseCaseChange={(id) => setActiveUseCase(id as UseCase)}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Navbar
          title="Community Intervention Actions"
          subtitle="Prioritized community interventions, budgets, and operational guides"
        />

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Custom Action Generator Form */}
          <div className="glass rounded-2xl p-5 border border-border space-y-3 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-accent/5 blur-xl rounded-full pointer-events-none" />
            <h3 className="text-sm font-semibold text-text flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-accent" />
              Generate Custom Strategic Scenarios
            </h3>
            <p className="text-xs text-muted">
              Provide context details (e.g., "rapid coastal flooding in district 4 with power outages") to receive custom actions from the Recommendation Agent.
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                placeholder="Enter specific community crisis context details..."
                value={context}
                onChange={(e) => setContext(e.target.value)}
                className="input-dark flex-1"
                disabled={loading}
              />
              <button
                onClick={handleCustomRecommend}
                disabled={loading}
                className="btn-primary text-xs justify-center sm:justify-start"
              >
                Generate Actions
              </button>
            </div>
          </div>

          {/* Action List Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <h4 className="text-xs font-bold text-muted uppercase tracking-wider">
                Prioritized Action Items for {USE_CASE_META[activeUseCase]?.name}
              </h4>
              <span className="text-[10px] text-muted">{actions.length} Intervention Cards</span>
            </div>

            {loading ? (
              <div className="h-[300px] flex flex-col items-center justify-center gap-2">
                <div className="streaming-dots">
                  <span />
                  <span />
                  <span />
                </div>
                <p className="text-xs text-muted">Compiling prioritized intervention steps...</p>
              </div>
            ) : actions.length === 0 ? (
              <div className="h-[200px] flex flex-col items-center justify-center gap-2 text-muted">
                <AlertCircle className="w-8 h-8 opacity-40" />
                <p className="text-xs">No active actions generated for this use case yet.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {actions.map((action, idx) => (
                  <ActionCard
                    key={action.id}
                    action={action}
                    delay={idx * 0.05}
                    onStatusChange={handleStatusChange}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
