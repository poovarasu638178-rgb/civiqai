/**
 * CiviqAI API Client
 * Handles all communication with the FastAPI backend.
 */

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

export type UseCase =
  | 'disaster_response'
  | 'healthcare'
  | 'energy'
  | 'public_safety'
  | 'environment'
  | 'education'
  | 'urban_mobility'
  | 'food_security'

export type Language = 'en' | 'hi' | 'id' | 'ja'

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp?: string
}

export interface DataPoint {
  label: string
  value: number
  unit?: string
  change?: number
  trend?: 'up' | 'down' | 'stable'
}

export interface MapMarker {
  lat: number
  lng: number
  label: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  value?: number
  metric_label?: string
  recommended_action?: string
}

export interface ChartData {
  type: 'line' | 'area' | 'bar' | 'pie' | 'heatmap'
  title: string
  labels: string[]
  datasets: Array<{
    label: string
    data: number[]
    color?: string
  }>
  unit?: string
}

export interface StreamChunk {
  type: 'text' | 'data' | 'error' | 'done'
  content?: string
  data?: {
    metrics?: DataPoint[]
    chart?: ChartData
    map_markers?: MapMarker[]
    sql_query?: string
    data_source?: string
  }
  session_id?: string
}

export interface ChatRequest {
  message: string
  session_id: string
  use_case?: UseCase
  language?: Language
  history?: ChatMessage[]
  include_data?: boolean
  include_map?: boolean
}

export interface InsightReport {
  id: string
  title: string
  use_case: UseCase
  region: string
  generated_at: string
  executive_summary: string
  sections: Array<{
    title: string
    content: string
    severity?: string
    chart?: ChartData
  }>
  recommendations: string[]
  data_sources: string[]
  confidence_score: number
}

export interface ActionItem {
  id: string
  title: string
  description: string
  use_case: UseCase
  priority: 'critical' | 'high' | 'medium' | 'low'
  effort: 'immediate' | 'short_term' | 'long_term'
  impact: number
  stakeholders: string[]
  estimated_cost?: string
  kpis: string[]
  status: 'pending' | 'in_progress' | 'completed'
}

export interface AlertRule {
  id?: string
  name: string
  use_case: UseCase
  metric: string
  operator: 'gt' | 'lt' | 'gte' | 'lte' | 'eq'
  threshold: number
  severity: 'low' | 'medium' | 'high' | 'critical'
  notify_email?: string
  active: boolean
}

export interface AlertEvent {
  id: string
  rule_id: string
  rule_name: string
  use_case: UseCase
  metric: string
  current_value: number
  threshold: number
  severity: 'low' | 'medium' | 'high' | 'critical'
  message: string
  triggered_at: string
  acknowledged: boolean
}

// ── API Helpers ──────────────────────────────────────────────────────────────

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  })
  if (!res.ok) {
    const err = await res.text()
    throw new Error(`API error ${res.status}: ${err}`)
  }
  return res.json() as Promise<T>
}

// ── Chat API ─────────────────────────────────────────────────────────────────

export function chatStream(request: ChatRequest): EventSource {
  // We use fetch + ReadableStream for SSE POST support
  return null as unknown as EventSource // placeholder — handled in useChat hook
}

export async function streamChat(
  request: ChatRequest,
  onData: (chunk: StreamChunk) => void,
  signal?: AbortSignal,
): Promise<void> {
  const res = await fetch(`${API_BASE}/api/chat/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(request),
    signal,
  })

  if (!res.ok) {
    throw new Error(`Chat error: ${res.status}`)
  }
  
  if (!res.body) throw new Error('No response body')
  
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    
    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n\n')
    buffer = lines.pop() || ''
    
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        try {
          const data = JSON.parse(line.slice(6))
          onData(data)
        } catch (e) {
          console.error('Failed to parse SSE chunk:', e)
        }
      }
    }
  }
}

// ── Insights API ─────────────────────────────────────────────────────────────

export const insightsApi = {
  generateStream: async (
    params: { use_case: UseCase; region?: string; time_range?: string; language?: Language },
    onProgress: (message: string) => void,
    onResult: (report: InsightReport) => void,
    onError: (error: any) => void
  ) => {
    try {
      const res = await fetch(`${API_BASE}/api/insights/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params)
      })
      if (!res.body) throw new Error('No body returned')
      
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n\n')
        buffer = lines.pop() || ''
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6))
              if (data.type === 'progress') onProgress(data.message)
              else if (data.type === 'result') onResult(data.report)
              else if (data.type === 'error') onError(new Error(data.message))
            } catch (e) {
              console.error('SSE Parse error', e)
            }
          }
        }
      }
    } catch (e) {
      onError(e)
    }
  },

  listUseCases: () => apiFetch<{ use_cases: Array<{ id: string; name: string; icon: string; description: string; datasets: string[] }> }>('/api/insights/use-cases'),

  getMetrics: (useCase: UseCase) =>
    apiFetch<{ use_case: string; metrics: DataPoint[] }>(`/api/insights/metrics/${useCase}`),
}

// ── Actions API ───────────────────────────────────────────────────────────────

export const actionsApi = {
  recommend: (params: { use_case: UseCase; context: string; region?: string; budget_tier?: string }) =>
    apiFetch<ActionItem[]>('/api/actions/recommend', {
      method: 'POST',
      body: JSON.stringify(params),
    }),

  getForUseCase: (useCase: UseCase) =>
    apiFetch<ActionItem[]>(`/api/actions/use-case/${useCase}`),
}

// ── Alerts API ────────────────────────────────────────────────────────────────

export const alertsApi = {
  getRules: () => apiFetch<AlertRule[]>('/api/alerts/rules'),
  createRule: (rule: AlertRule) =>
    apiFetch<AlertRule>('/api/alerts/rules', { method: 'POST', body: JSON.stringify(rule) }),
  deleteRule: (id: string) =>
    apiFetch<{ deleted: string }>(`/api/alerts/rules/${id}`, { method: 'DELETE' }),

  getEvents: (params?: { acknowledged?: boolean; severity?: string }) => {
    const qs = new URLSearchParams()
    if (params?.acknowledged !== undefined) qs.set('acknowledged', String(params.acknowledged))
    if (params?.severity) qs.set('severity', params.severity)
    return apiFetch<AlertEvent[]>(`/api/alerts/events?${qs}`)
  },
  acknowledgeEvent: (id: string) =>
    apiFetch<{ acknowledged: string }>(`/api/alerts/events/${id}/acknowledge`, { method: 'PATCH' }),
  getSummary: () =>
    apiFetch<{ total_rules: number; total_events: number; unacknowledged: number; by_severity: Record<string, number> }>('/api/alerts/summary'),
}

// ── Data API ──────────────────────────────────────────────────────────────────

export const dataApi = {
  query: (params: { natural_language: string; use_case?: UseCase; max_rows?: number }) =>
    apiFetch<{
      sql: string; rows: Record<string, unknown>[]; total_rows: number;
      columns: string[]; execution_time_ms: number; data_source: string
    }>('/api/data/query', { method: 'POST', body: JSON.stringify(params) }),

  listDatasets: () => apiFetch<{ datasets: unknown[] }>('/api/data/datasets'),

  preview: (datasetKey: string, limit?: number) =>
    apiFetch<{ dataset: string; rows: Record<string, unknown>[]; total: number; sql: string }>(`/api/data/preview/${datasetKey}?limit=${limit || 10}`),
}

// ── Export API ────────────────────────────────────────────────────────────────

export async function downloadPDF(useCase: UseCase, region?: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/export/pdf`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ use_case: useCase, region: region || 'Global', language: 'en' }),
  })
  if (!res.ok) throw new Error('PDF export failed')
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `civiqai_${useCase}_report.pdf`
  a.click()
  URL.revokeObjectURL(url)
}

// ── Health ────────────────────────────────────────────────────────────────────

export const healthCheck = () =>
  apiFetch<{ status: string; version: string; services: Record<string, string> }>('/health')
