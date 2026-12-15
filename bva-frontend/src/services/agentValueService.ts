import { API_URL } from './apiBase'
import { getJson } from './httpClient'

/** Valor de los agentes (paso 6): solo conteos, montos e ids, nunca datos de personas. */
const cookie = { credentials: 'include' as const }

export type ValueMetric = { key: string; value: number; currency?: string; approximate?: true }
export type Reliability = { total: number; ok: number; approval: number; verification: number; error: number }
export type LicensePrice = { price: string; tax: string; total: string; currency: string }
export type SetupHints = { missing: { data: string[]; action: string | null }; catalog: boolean; hours: boolean; whatsapp: boolean; schedule: boolean }

export type AgentValue = {
  code: string
  name: string
  licensed: boolean
  active: boolean
  metrics: ValueMetric[]
  minutesSaved: number
  runs: Reliability
  previous: { metrics: ValueMetric[]; minutesSaved: number; runs: number }
  price: LicensePrice | null
  setup: SetupHints | null
}

export type TenantAgentValue = {
  month: string
  partial: boolean
  timezone: string
  compare: { month: string; until: string }
  assumptions: { attributionDays: number; minutes: Record<string, number> }
  agents: AgentValue[]
  totals: { minutesSaved: number }
}

export type PlatformValueRow = {
  tenantId: string
  tenantName: string
  isTest: boolean
  isPlatform: boolean
  code: string
  name: string
  licenseSource: string | null
  metrics: ValueMetric[]
  minutesSaved: number
  runs: Reliability
  aiCost: string
  price: string | null
  /** Solo licencias pagadas: precio sin IVA. Prueba, cortesía o manual: null (sin ingreso). */
  revenue: string | null
  /** revenue − aiCost; null sin ingreso. */
  margin: string | null
}

export type IdleLicense = { tenantId: string; tenantName: string; code: string; licenseSource: string; activeFrom: string; lastRunAt: string | null }

export type PlatformAgentValue = {
  month: string
  filters: { excludePlatform: boolean; excludeTest: boolean }
  idleDays: number
  rows: PlatformValueRow[]
  idle: IdleLicense[]
}

/** GET /api/agents/value — la empresa sale de la sesión. */
export const fetchAgentValue = (month: string | null, signal: AbortSignal) =>
  getJson<TenantAgentValue>(`${API_URL}/agents/value${month ? `?month=${encodeURIComponent(month)}` : ''}`, { ...cookie, signal })

/** GET /api/admin/agents/value — por defecto sin BVA ni empresas de prueba. */
export const fetchPlatformAgentValue = (query: { month: string | null; platform: boolean; test: boolean }, signal: AbortSignal) => {
  const params = new URLSearchParams()
  if (query.month) params.set('month', query.month)
  if (query.platform) params.set('platform', 'include')
  if (query.test) params.set('test', 'include')
  const qs = params.toString()
  return getJson<PlatformAgentValue>(`${API_URL}/admin/agents/value${qs ? `?${qs}` : ''}`, { ...cookie, signal })
}
