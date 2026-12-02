import { API_URL } from './apiBase'
import { getJson, patchJson, postJson } from './httpClient'
import type { Id } from './adminTenantService'

const options = { credentials: 'include' as const }
const usersUrl = (id: Id) => `${API_URL}/admin/tenants/${encodeURIComponent(String(id))}/users`
export type SupportUser = { id: Id; fullName: string; email: string; role: 'owner' | 'admin' | 'agent' | 'viewer'; status: 'active' | 'disabled' | 'invited'; lastLoginAt: string | null }
export type SupportRun = { id: string; tenantId: string; tenantName: string | null; agent: string | null; result: 'ok' | 'revisar' | 'error'; executedAt: string; durationMs: number }
export type RunFilters = { tenantId: string; agent: string; result: string; before: string }
export const fetchSupportRuns = (filters: RunFilters, signal?: AbortSignal) => {
  const query = new URLSearchParams({ limit: '50' })
  for (const [key, value] of Object.entries(filters)) if (value.trim()) query.set(key, value.trim())
  return getJson<{ runs: SupportRun[] }>(`${API_URL}/admin/agent-runs?${query}`, { ...options, signal })
}
export const fetchSupportUsers = (id: Id, signal?: AbortSignal) => getJson<{ users: SupportUser[] }>(usersUrl(id), { ...options, signal })
export const sendSupportLink = (id: Id, userId: Id) => postJson(`${usersUrl(id)}/${encodeURIComponent(String(userId))}/password-link`, {}, options)
export const setSupportStatus = (id: Id, userId: Id, status: 'active' | 'disabled') => patchJson(`${usersUrl(id)}/${encodeURIComponent(String(userId))}`, { status }, options)
