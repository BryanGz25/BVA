import { getJson, postJson, patchJson } from './httpClient'
import { API_URL } from './apiBase'
import type { Id } from './adminTenantService'
export type PlatformNote = {
  id: Id
  tenantId: Id
  tenant: string | null
  author: string | null
  body: string
  createdAt: string
  updatedAt: string
}
const options = { credentials: 'include' as const }
const base = `${API_URL}/platform/notes`
export function fetchPlatformNotes(tenantId: string, page: number, signal: AbortSignal) {
  const query = new URLSearchParams({
    page: String(page),
    limit: '20',
    ...(tenantId ? { tenantId } : {}),
  })
  return getJson<{ items: PlatformNote[]; pages: number }>(`${base}?${query}`, {
    ...options,
    signal,
  })
}
export const createPlatformNote = (tenantId: string, body: string) =>
  postJson(base, { tenantId, body }, options)
export const updatePlatformNote = (id: Id, body: string) =>
  patchJson(`${base}/${encodeURIComponent(String(id))}`, { body }, options)
