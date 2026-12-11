import { deleteJson, getJson, patchJson, postJson } from './httpClient'
import { API_URL } from './apiBase'
import type { Id } from './adminTenantService'
import type { RequestStatus } from './panelExtrasService'

/** Solicitudes (CRM de BVA) y promociones del panel de super administrador (cookie HttpOnly). */
const withCookie = { credentials: 'include' as const }
const base = `${API_URL}/admin`
const idUrl = (resource: string, id: Id) => `${base}/${resource}/${encodeURIComponent(String(id))}`

type Page<T> = { items: T[]; total: number; page: number }

export type AdminRequest = {
  id: Id
  tenantId: Id | null
  tenantName?: string | null
  type: 'contact' | 'purchase'
  status: RequestStatus
  name: string
  email: string
  phone: string | null
  message: string | null
  createdAt: string
}
export type AdminNote = { id: Id; body: string; createdAt: string }
/** Mensaje de la conversación que el cliente ve en /seguimiento. */
export type AdminMessage = { id: Id; sender: 'client' | 'bva'; body: string; createdAt: string }

export type CampaignStatus = 'draft' | 'active' | 'paused'
export type AdminCampaign = {
  id: Id
  tenantId: Id | null
  tenantName?: string | null
  kind: 'promotion' | 'campaign'
  title: string
  discountPercent: number | null
  startsAt: string
  endsAt: string
  status: CampaignStatus
}
export type NewCampaign = {
  kind: AdminCampaign['kind']
  title: string
  discountPercent?: number
  startsAt: string
  endsAt: string
  tenantId?: string
}

export function fetchAdminRequests({ status, page, tenantId }: { status: string; page: number; tenantId?: string }, signal?: AbortSignal) {
  const query = new URLSearchParams({ page: String(page), limit: '20', ...(status ? { status } : {}), ...(tenantId ? { tenantId } : {}) })
  return getJson<Page<AdminRequest>>(`${base}/requests?${query}`, { ...withCookie, signal })
}

export const fetchAdminRequest = (id: Id, signal?: AbortSignal) =>
  getJson<{ request: AdminRequest; notes: AdminNote[]; messages?: AdminMessage[]; trackingCode?: string }>(idUrl('requests', id), { ...withCookie, signal })

export const setAdminRequestStatus = (id: Id, status: RequestStatus) => patchJson(idUrl('requests', id), { status }, withCookie)

export const addAdminNote = (id: Id, body: string) => postJson(`${idUrl('requests', id)}/notes`, { body }, withCookie)

/** Respuesta de BVA que el cliente ve en /seguimiento (la API también avisa a n8n con «request.reply»). */
export const replyAdminRequest = (id: Id, body: string) => postJson(`${idUrl('requests', id)}/messages`, { body }, withCookie)

export const fetchCampaigns = (page: number, signal?: AbortSignal) =>
  getJson<Page<AdminCampaign>>(`${base}/campaigns?page=${page}&limit=20`, { ...withCookie, signal })

export const createCampaign = (input: NewCampaign) => postJson(`${base}/campaigns`, input, withCookie)

export const publishCampaign = (id: Id) => patchJson(idUrl('campaigns', id), { status: 'active' }, withCookie)

/** DELETE pausa la promoción (no se borra). */
export const pauseCampaign = (id: Id) => deleteJson(idUrl('campaigns', id), withCookie)
