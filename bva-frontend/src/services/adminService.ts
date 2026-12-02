import { getJson, patchJson } from './httpClient'
import { API_URL } from './apiBase'

/** Llamadas reales del panel de super administrador (la sesión viaja en la cookie HttpOnly). */
const withCookie = { credentials: 'include' as const }

export type AdminDeletionRequest = {
  id: number | string
  tenantId: number | string
  userId: number | string
  tenantName?: string | null
  userEmail?: string | null
  reason: string | null
  status: 'pending' | 'completed' | 'rejected'
  createdAt: string
  resolvedAt: string | null
}

export const fetchDeletionRequests = (status: string, signal?: AbortSignal) =>
  getJson<{ items: AdminDeletionRequest[]; total: number }>(`${API_URL}/admin/deletion-requests${status ? `?status=${status}` : ''}`, { ...withCookie, signal })

export const resolveDeletionRequest = (id: AdminDeletionRequest['id'], status: 'completed' | 'rejected') =>
  patchJson(`${API_URL}/admin/deletion-requests/${encodeURIComponent(String(id))}`, { status }, withCookie)
