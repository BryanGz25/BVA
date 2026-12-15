import { getBlob, getJson, postJson } from './httpClient'
import { API_URL } from './apiBase'
import type { ApiIndustry, ApiTenantStatus } from './adminTenantService'

/** Métricas del negocio y correos de BVA a sus clientes (panel de super administrador). */
const withCookie = { credentials: 'include' as const }
const base = `${API_URL}/admin`

export type AdminMetrics = {
  today: string
  visits: {
    today: number
    last7: number
    last30: number
    previous30: number
    bva30: number
    clientSites30: number
    byDay: { day: string; views: number }[]
    topPages: { path: string; views: number }[]
    topSites: { slug: string; name: string; views: number }[]
  }
  subscriptions: {
    total: number
    byStatus: Partial<Record<'trialing' | 'active' | 'past_due', number>>
    byPlan: Partial<Record<'starter' | 'growth' | 'pro', number>>
    trialsEnding7: number
    newTenants30: number
    trialConversion: number
    byIndustry: Partial<Record<ApiIndustry, number>>
  }
  ai: {
    tenantsUsing30: number
    tenantsWithLicense: number
    tenantsWithSubscription: number
    runs30: number
    promptTokens30: number
    byResult: Partial<Record<'ok' | 'revisar' | 'error', number>>
    /** «revisar» separado: aprobación por diseño o verificación fallida (API desde 15/12/2026). */
    reliability?: { total: number; ok: number; approval: number; verification: number; error: number }
    /** La misma división por agente (API desde 15/12/2026). */
    reliabilityByAgent?: { code: string; name?: string; total: number; ok: number; approval: number; verification: number; error: number }[]
    topAgents: { code: string; name: string; runs: number }[]
  }
  people: { active: number; activeLast7: number }
}

export const fetchMetrics = (signal?: AbortSignal) => getJson<AdminMetrics>(`${base}/metrics`, { ...withCookie, signal })

/** Empresa con bot o agentes de catálogo y sin ningún producto ni servicio activo. */
export type CatalogAlert = { tenantId: string; name: string; slug: string; whatsapp: boolean; agents: string[] }

export const fetchCatalogAlerts = async (signal?: AbortSignal) =>
  (await getJson<{ tenants: CatalogAlert[] }>(`${base}/agents/catalog-alerts`, { ...withCookie, signal })).tenants

export type MailPurpose = 'service' | 'marketing'
export type MailRole = 'owner' | 'admin' | 'agent' | 'viewer'
export type MailPlan = 'starter' | 'growth' | 'pro'
export type Audience = {
  tenantStatuses: ApiTenantStatus[]
  industries: ApiIndustry[]
  plans: MailPlan[]
  tenantIds: string[]
  roles: MailRole[]
}
export type AudiencePreview = { tenants: number; recipients: number; max: number; sample: { email: string; name: string; tenant: string }[] }
export type Broadcast = {
  id: number | string
  subject: string
  purpose: MailPurpose
  recipients: number
  sent: number
  failed: number
  status: 'sending' | 'sent' | 'failed'
  createdAt: string
}

export const previewAudience = (audience: Audience, purpose: MailPurpose) =>
  postJson(`${base}/emails/preview`, { audience, purpose }, withCookie) as Promise<AudiencePreview>

export const sendBroadcast = (input: { audience: Audience; purpose: MailPurpose; subject: string; body: string }) =>
  postJson(`${base}/emails`, input, { ...withCookie, timeoutMs: 20000 }) as Promise<{ broadcast: Broadcast }>

export const fetchBroadcasts = (signal?: AbortSignal) =>
  getJson<{ items: Broadcast[]; total: number }>(`${base}/emails?limit=10`, { ...withCookie, signal })

export type SearchResults = {
  tenants: { id: string; name: string; slug: string; status: string }[]
  users: { id: string; tenantId: string; tenant: string; name: string; email: string; role: string }[]
  payments: { id: string; tenantId: string; tenant: string; amount: string; currency: string; status: string; paidOn: string; reference: string | null }[]
  requests: { id: string; name: string; email: string; status: string; createdAt: string }[]
}

/** Búsqueda general del panel: empresas, personas, pagos y solicitudes hechas a BVA. */
export const searchAdmin = (q: string, signal?: AbortSignal) =>
  getJson<SearchResults>(`${base}/search?q=${encodeURIComponent(q)}`, { ...withCookie, signal })

export type ExportKind = 'empresas' | 'usuarios' | 'suscripciones' | 'pagos' | 'solicitudes' | 'bitacora'

/** Descarga una tabla completa en CSV (el servidor deja la exportación en la bitácora). */
export const downloadExport = (kind: ExportKind) => getBlob(`${base}/export?tipo=${kind}`, withCookie)
