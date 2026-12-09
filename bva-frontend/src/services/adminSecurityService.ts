import { deleteJson, getJson, postJson } from './httpClient'
import { API_URL } from './apiBase'
import type { AdminActivity, Id } from './adminTenantService'

/** Bitácora, ingresos, bloqueos y sesiones del panel de super administrador (cookie HttpOnly). */
const withCookie = { credentials: 'include' as const }
const base = `${API_URL}/admin`

type Page<T> = { items: T[]; total: number; page: number }

export type LoginRecord = { id: Id; identifier: string; success: boolean; ip: string; createdAt: string }
export type SecurityBlockView = { id: Id; kind: 'ip' | 'user'; label: string; reason: string; createdAt: string }
export type SessionView = { id: string; kind: 'user' | 'super_admin'; subjectId: Id; email?: string | null; tenantName?: string | null; ip: string; lastActivityAt: string }

export function fetchAuditLogs({ action, page, tenantId, limit = 25 }: { action: string; page: number; tenantId?: Id; limit?: number }, signal?: AbortSignal) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit), ...(action ? { action } : {}), ...(tenantId ? { tenantId: String(tenantId) } : {}) })
  return getJson<Page<AdminActivity>>(`${base}/audit-logs?${query}`, { ...withCookie, signal })
}

export function fetchLogins({ onlyFailed, page }: { onlyFailed: boolean; page: number }, signal?: AbortSignal) {
  const query = new URLSearchParams({ page: String(page), limit: '15', ...(onlyFailed ? { success: 'false' } : {}) })
  return getJson<Page<LoginRecord>>(`${base}/logins?${query}`, { ...withCookie, signal })
}

export const fetchBlocks = (signal?: AbortSignal) => getJson<Page<SecurityBlockView>>(`${base}/security/blocks?limit=100`, { ...withCookie, signal })

export const blockIp = (ip: string, reason: string) => postJson(`${base}/security/blocks`, { kind: 'ip', ip, reason }, withCookie)

export const releaseBlock = (id: Id) => deleteJson(`${base}/security/blocks/${encodeURIComponent(String(id))}`, withCookie)

export const fetchSessions = (signal?: AbortSignal) => getJson<Page<SessionView>>(`${base}/security/sessions?limit=100`, { ...withCookie, signal })

export const revokeSession = (id: string) => deleteJson(`${base}/security/sessions/${encodeURIComponent(id)}`, withCookie)
