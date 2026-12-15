import { getJson, patchJson, postJson, putJson } from './httpClient'
import { API_URL } from './apiBase'

/** Empresas, módulos y licencias de agentes del panel de super administrador (cookie HttpOnly). */
const withCookie = { credentials: 'include' as const }
const base = `${API_URL}/admin`
const tenantUrl = (id: Id) => `${base}/tenants/${encodeURIComponent(String(id))}`

export type Id = number | string
export type ApiTenantStatus = 'trial' | 'active' | 'suspended' | 'cancelled'
export type ApiIndustry = 'services' | 'health' | 'tourism' | 'ecommerce' | 'other'

/** Cobro de la empresa: suscripción sin cancelar, si ya venció y pagos por confirmar. */
export type TenantBilling = {
  subscription?: {
    plan: 'starter' | 'growth' | 'pro'
    billingCycle: 'monthly' | 'yearly'
    price: string
    currency: string
    currentPeriodEnd: string
    due: 'grace' | 'expired' | null
  } | null
  pendingPayments?: number
}

export type ApiTenant = TenantBilling & {
  id: Id
  slug: string
  name: string
  industry: ApiIndustry
  primaryColor: string
  logoUrl: string | null
  status: ApiTenantStatus
  createdAt: string
} & Partial<TenantLegal> & {
  /** Motivo del último cambio de estado (suspensión o cancelación). */
  statusReason?: string | null
  /** Solo en la lista: uso de los últimos 30 días. */
  usage?: TenantUsage
  /** Empresa de prueba: /admin puede excluirla del valor de los agentes. */
  isTest?: boolean
}

/** Datos legales y de contacto de la empresa (para facturar y escribirle). */
export type TenantLegal = {
  legalName: string | null
  legalId: string | null
  phone: string | null
  billingEmail: string | null
  address: string | null
}

export type TenantUsage = { users: number; lastLoginAt: string | null; visits30: number; aiRuns30: number }

/** Resumen de una empresa: personas, sesiones, visitas, IA, módulos y cobros. */
export type TenantOverview = {
  people: { active: number; invited: number; disabled: number }
  lastLoginAt: string | null
  openSessions: number
  visits: { last30: number; byDay: { day: string; views: number }[] }
  ai: { runs30: number; promptTokens30: number }
  modules: number
  billing: { paidTotal: number; pendingPayments: number }
}

/** BVA como empresa: sus socios son los dueños de la empresa de plataforma. */
export type PlatformCompany = {
  id: Id
  name: string
  slug: string
  status: ApiTenantStatus
  primaryColor: string
  partners: { id: Id; fullName: string; email: string; status: string; lastLoginAt: string | null }[]
}

export type TenantListFilters = { q: string; status: string; industry: string; plan: string; billing: string; sort: string; page: number }

export type AdminActivity = {
  id: Id
  actorLabel: string | null
  actorKind: string
  tenantId: Id | null
  tenantName?: string | null
  action: string
  ip: string | null
  createdAt: string
}

export type AdminDashboard = {
  tenants: { total: number; byStatus: Partial<Record<ApiTenantStatus, number>> }
  requests: { new: number; open: number }
  campaigns: { active: number }
  security: { activeBlocks: number; openSessions: number; failedLogins24h: number }
  attention: {
    pendingPayments: number
    graceSubscriptions: number
    expiredSubscriptions: number
    pendingDeletions: number
    agentOrdersInReview: number
    /** Tickets de soporte que esperan respuesta de BVA y los que ya pasaron el plazo. */
    openTickets?: number
    overdueTickets?: number
  }
  /** Agentes de IA vendidos: lo que suman al mes (CRC, con IVA) y cuántos hay por estado. */
  agentBilling?: { monthlyRecurring: number; active: number; grace: number; paused: number }
  /** Empresas con plan según el pago: al día, en sus 5 días de gracia o vencidas. */
  planStanding?: { upToDate: number; grace: number; expired: number }
  recentActivity: AdminActivity[]
}

export type AgentLicenseView = {
  code: string
  name: string
  area: string
  licensed: boolean
  activeFrom: string | null
  activeUntil: string | null
}
export type TenantLicenses = { licenses: AgentLicenseView[]; moduleEnabled: boolean }

export type NewTenant = {
  slug: string
  name: string
  industry: ApiIndustry
  primaryColor: string
  owner?: { email: string; fullName: string; password: string }
}

export const fetchDashboard = (signal?: AbortSignal) => getJson<AdminDashboard>(`${base}/dashboard`, { ...withCookie, signal })

export const fetchModuleCatalog = (signal?: AbortSignal) =>
  getJson<{ modules: { key: string; label: string }[] }>(`${base}/modules`, { ...withCookie, signal })

export function fetchTenants({ page, ...filters }: TenantListFilters, signal?: AbortSignal) {
  const query = new URLSearchParams({ page: String(page), limit: '25' })
  for (const [key, value] of Object.entries(filters)) if (value) query.set(key, value)
  return getJson<{ items: ApiTenant[]; total: number; page: number; platform?: PlatformCompany | null }>(`${base}/tenants?${query}`, { ...withCookie, signal })
}

export const fetchTenantDetail = (id: Id, signal?: AbortSignal) =>
  getJson<{ tenant: ApiTenant; modules: string[] }>(tenantUrl(id), { ...withCookie, signal })

export const createTenant = async (input: NewTenant) =>
  ((await postJson(`${base}/tenants`, input, withCookie)) as { tenant: ApiTenant }).tenant

export const fetchTenantOverview = async (id: Id, signal?: AbortSignal) =>
  (await getJson<{ overview: TenantOverview }>(`${tenantUrl(id)}/overview`, { ...withCookie, signal })).overview

export type TenantChanges = Partial<Pick<ApiTenant, 'name' | 'industry' | 'primaryColor' | 'status' | 'statusReason' | 'isTest'> & TenantLegal>

export const updateTenant = (id: Id, changes: TenantChanges) =>
  patchJson(tenantUrl(id), changes, withCookie)

/** Mismo estado para varias empresas (todas o ninguna). La de BVA nunca se suspende desde aquí. */
export const bulkTenantStatus = async (ids: Id[], status: ApiTenantStatus, statusReason: string | null) =>
  (await postJson(`${base}/tenants/bulk-status`, { ids: ids.map(String), status, statusReason }, withCookie)) as { updated: number; skipped: number }

export const setTenantModules = (id: Id, modules: Record<string, boolean>) => putJson(`${tenantUrl(id)}/modules`, { modules }, withCookie)

export const fetchLicenses = (id: Id, signal?: AbortSignal) =>
  getJson<TenantLicenses>(`${tenantUrl(id)}/agent-licenses`, { ...withCookie, signal })

export const saveLicenses = (id: Id, agents: Record<string, boolean>, months: number | null) =>
  putJson(`${tenantUrl(id)}/agent-licenses`, { agents, months }, withCookie)
