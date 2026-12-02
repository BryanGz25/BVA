import { deleteJson, getJson, patchJson, postJson } from './httpClient'
import { API_URL } from './apiBase'
import type { AgentRunView } from './tenantPanelService'

/** Panel de empresa: aprobaciones y tokens de agentes, seguimiento de solicitudes e indicadores. */
const withCookie = { credentials: 'include' as const }
const segment = (id: number | string) => encodeURIComponent(String(id))

/* ---------- Agentes ---------- */

export type AgentTokenView = {
  id: string
  name: string
  prefix: string
  agents: string[]
  expiresAt: string
  revokedAt: string | null
  lastUsedAt: string | null
}

export const approveRun = async (id: string) =>
  ((await postJson(`${API_URL}/agent-runs/${segment(id)}/approve`, {}, withCookie)) as { run: AgentRunView }).run

export const fetchAgentTokens = async (signal?: AbortSignal) =>
  (await getJson<{ agentTokens: AgentTokenView[] }>(`${API_URL}/agent-tokens`, { ...withCookie, signal })).agentTokens

/** El valor completo del token solo llega en esta respuesta: no se guarda en el navegador. */
export const createAgentToken = async (input: { name: string; agents: string[]; expiresInDays: number }) =>
  (await postJson(`${API_URL}/agent-tokens`, input, withCookie)) as { token: string; agentToken: AgentTokenView }

export const revokeAgentToken = (id: string) => deleteJson(`${API_URL}/agent-tokens/${segment(id)}`, withCookie)

/* ---------- Seguimiento de solicitudes ---------- */

export type RequestStatus = 'new' | 'in_progress' | 'won' | 'lost' | 'closed'
export type Assignee = { id: string; fullName: string; role: string }
export type FollowUpNote = { id: string; body: string; author: string | null; createdAt: string }
export type FollowUp = {
  request: { id: string; status: RequestStatus; assignedTo: string | null }
  notes: FollowUpNote[]
}

export const fetchAssignees = async (signal?: AbortSignal) =>
  (await getJson<{ items: Assignee[] }>(`${API_URL}/tenant/assignees`, { ...withCookie, signal })).items

export const fetchFollowUp = (id: number | string, signal?: AbortSignal) =>
  getJson<FollowUp>(`${API_URL}/tenant/requests/${segment(id)}`, { ...withCookie, signal })

export const updateFollowUp = async (id: number | string, changes: { status?: RequestStatus; assignedTo?: string | null }) =>
  (await patchJson(`${API_URL}/tenant/requests/${segment(id)}`, changes, withCookie)) as FollowUp

export const addFollowUpNote = async (id: number | string, body: string) =>
  ((await postJson(`${API_URL}/tenant/requests/${segment(id)}/notes`, { body }, withCookie)) as { note: FollowUpNote }).note

/* ---------- Indicadores: tipo de cambio y clima ---------- */

export type ExchangeRateView = { date: string; buy: number; sell: number; source: string }
export type WeatherDay = { date: string; summary: string; tempMax: number; tempMin: number; rainProbability: number | null }

/** El servidor puede reintentar la fuente externa (5 s + 5 s): se espera un poco más. */
const slow = { ...withCookie, timeoutMs: 12000 }

export const fetchExchangeRate = async (signal?: AbortSignal) =>
  (await getJson<{ rate: ExchangeRateView }>(`${API_URL}/fx/bccr`, { ...slow, signal })).rate

export const fetchWeather = async (lat: number, lon: number, signal?: AbortSignal) =>
  (await getJson<{ weather: { days: WeatherDay[] } }>(`${API_URL}/weather?lat=${lat}&lon=${lon}`, { ...slow, signal })).weather.days
