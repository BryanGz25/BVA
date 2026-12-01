import { API_URL } from './authService'
import { getJson, postJson } from './httpClient'

/** Claves de módulo del catálogo del backend (bva-backend/src/config/modules.ts). */
export type ModuleKey = 'crm' | 'appointments' | 'tourism' | 'commerce' | 'campaigns' | 'ai_agents'

/** Lo que entrega GET /api/tenant/overview para arrancar el panel del cliente. */
export type ClientOverview = {
  tenant: {
    name: string
    slug: string
    industry: string
    primaryColor: string
    logoUrl: string | null
    status: string
  }
  user: { fullName: string; email: string; role: string }
  modules: ModuleKey[]
  subscription: {
    plan: string
    status: string
    billingCycle: 'monthly' | 'yearly'
    price: number
    currentPeriodEnd: string
  } | null
  summary: Partial<Record<ModuleKey, Record<string, number>>>
}

export type Row = Record<string, string | number | boolean | null>

/** Listados de cada módulo: cada uno trae una o dos tablas (p. ej. clientes y oportunidades). */
export type ModuleData = Record<string, Row[]>

const ENDPOINT: Record<ModuleKey, string> = {
  crm: 'crm',
  appointments: 'appointments',
  tourism: 'tourism',
  commerce: 'commerce',
  campaigns: 'campaigns',
  ai_agents: 'ai-agents',
}

const withSession = { credentials: 'include' as const }

/** Pide el resumen del panel. Lanza HttpError 401 si no hay sesión de empresa. */
export function fetchClientOverview(signal?: AbortSignal): Promise<ClientOverview> {
  return getJson<ClientOverview>(`${API_URL}/tenant/overview`, { ...withSession, signal })
}

/** Pide los listados de un módulo habilitado (403 si BVA no se lo activó). */
export function fetchModuleData(key: ModuleKey, signal?: AbortSignal): Promise<ModuleData> {
  return getJson<ModuleData>(`${API_URL}/tenant/${ENDPOINT[key]}`, { ...withSession, signal })
}

/** Cierra la sesión del usuario de la empresa (el servidor borra la cookie). */
export async function logoutClient(): Promise<void> {
  await postJson(`${API_URL}/auth/logout`, {}, withSession)
}
