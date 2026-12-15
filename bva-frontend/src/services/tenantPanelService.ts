import { getJson, patchJson, postJson } from './httpClient'
import { API_URL } from './apiBase'
import type { AgentFormField } from '../utils/agentForm'

/** Toda llamada del panel de empresas: la sesión viaja en la cookie HttpOnly. */
const withCookie = { credentials: 'include' as const }

export type TenantRole = 'owner' | 'admin' | 'agent' | 'viewer'

export const USER_AREAS = ['general', 'contabilidad', 'marketing', 'rrhh', 'ventas', 'operaciones', 'atencion'] as const
export type UserArea = (typeof USER_AREAS)[number]

export type TenantUser = {
  id: number | string
  email: string
  fullName: string
  role: TenantRole
  status: 'active' | 'invited' | 'disabled'
  area?: UserArea | null
  lastLoginAt: string | null
  createdAt: string
}

export type TenantInfo = {
  name: string
  slug: string
  status: 'trial' | 'active' | 'suspended' | 'cancelled'
  industry: string
  primaryColor: string
  logoUrl: string | null
  /** Decoración de temporada de su página (off, auto o una festividad). */
  decor?: string
  createdAt: string
}

export type TenantRequest = {
  id: number | string
  code: string
  type: 'contact' | 'purchase'
  status: 'new' | 'in_progress' | 'won' | 'lost' | 'closed'
  name: string
  email: string
  phone: string | null
  message: string | null
  createdAt: string
}

export type DeletionRequest = {
  id: number | string
  status: 'pending' | 'completed' | 'rejected'
  reason: string | null
  createdAt: string
  resolvedAt: string | null
}

export const fetchMe = async (signal?: AbortSignal) =>
  (await getJson<{ user: TenantUser }>(`${API_URL}/auth/me`, { ...withCookie, signal })).user

export const fetchTenant = (signal?: AbortSignal) =>
  getJson<{ tenant: TenantInfo; modules: string[] }>(`${API_URL}/tenant`, { ...withCookie, signal })

/** Marca de la propia empresa (dueño o administrador). */
export async function updateBranding(input: { primaryColor: string; logoUrl: string | null; decor?: string }) {
  const reply = (await patchJson(`${API_URL}/tenant/branding`, input, withCookie)) as { branding: Pick<TenantInfo, 'primaryColor' | 'logoUrl' | 'decor'> }
  return reply.branding
}

export const fetchRequests = (page = 1, signal?: AbortSignal) =>
  getJson<{ items: TenantRequest[]; total: number; page: number }>(`${API_URL}/tenant/requests?page=${page}`, { ...withCookie, signal })

export const fetchUsers = async (signal?: AbortSignal) =>
  (await getJson<{ items: TenantUser[] }>(`${API_URL}/users`, { ...withCookie, signal })).items

export async function createTeamUser(input: { fullName: string; email: string; password: string; role: TenantRole; area?: UserArea }) {
  return postJson(`${API_URL}/users`, input, withCookie)
}

export const fetchDeletionRequests = async (signal?: AbortSignal) =>
  (await getJson<{ items: DeletionRequest[] }>(`${API_URL}/account/deletion-requests`, { ...withCookie, signal })).items

export async function requestDeletion(password: string, reason: string) {
  return postJson(`${API_URL}/account/deletion-requests`, { password, reason: reason.trim() || undefined }, withCookie)
}

/** Agente del catálogo visto por la empresa: si tiene licencia y si este usuario puede ejecutarlo. */
export type PanelAgent = {
  code: string
  slug: string
  name: string
  area: string
  description: string
  inputExample: unknown
  /** Campos del formulario del agente (los describe la API): el panel no pide JSON. */
  form?: AgentFormField[]
  licensed: boolean
  canRun: boolean
  /** Módulos que usa (basta uno de `data`) y el que necesita su acción; los que le faltan a la empresa. */
  needs?: { data: string[]; action: string | null }
  missing?: { data: string[]; action: string | null }
  /** Qué se puede hacer con su resultado (enviar WhatsApp, guardar borradores…). */
  actions?: string[]
}

/** Una ejecución de la bitácora de agentes (`agent_runs`). */
export type AgentRunView = {
  id: string
  agent: string | null
  trigger: 'user' | 'token' | 'whatsapp' | 'schedule'
  inputSummary: string
  result: 'ok' | 'revisar' | 'error'
  /** El servidor no lo envía al rol de solo lectura. */
  output?: unknown
  reviewReason: string | null
  error: string | null
  durationMs: number
  executedAt: string
  approvedBy?: string | null
  approvedAt?: string | null
}

export const fetchAgents = (signal?: AbortSignal) =>
  getJson<{ agents: PanelAgent[]; configured: boolean }>(`${API_URL}/agents`, { ...withCookie, signal })

/** Productos y servicios activos; `empty` sin ninguno (en BVA cuentan también los agentes que vende). */
export type CatalogStatus = { services: number; products: number; agents?: number; empty: boolean }

export const fetchCatalogStatus = (signal?: AbortSignal) => getJson<CatalogStatus>(`${API_URL}/agents/catalog-status`, { ...withCookie, signal })

export const fetchAgentRuns = async (signal?: AbortSignal) =>
  (await getJson<{ runs: AgentRunView[] }>(`${API_URL}/agent-runs?limit=20`, { ...withCookie, signal })).runs

/** Ejecuta un agente con su entrada (JSON). La API revisa permiso, licencia y entrada, y lo registra. */
export async function runAgent(slug: string, input: unknown): Promise<AgentRunView | null> {
  const reply = (await postJson(`${API_URL}/agents/${encodeURIComponent(slug)}/run`, input, { ...withCookie, timeoutMs: 100_000 })) as { run?: AgentRunView } | null
  return reply?.run ?? null
}

/** Cierra la sesión de la empresa (el servidor borra la cookie). */
export async function logoutTenant(): Promise<void> {
  await postJson(`${API_URL}/auth/logout`, {}, withCookie)
}
