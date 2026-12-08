import { getJson, patchJson, postJson, putJson } from './httpClient'
import { API_URL } from './apiBase'

export type WhatsappPurpose = 'support' | 'sales'
/** `off`: servicio inactivo o servidor sin WAHA; `missing`: el número todavía no se conectó. */
export type WhatsappState = 'off' | 'missing' | 'unreachable' | 'STOPPED' | 'STARTING' | 'SCAN_QR_CODE' | 'WORKING' | 'FAILED'

export type WhatsappConnection = {
  enabled: boolean
  purpose: WhatsappPurpose
  /** Sin IVA, con dos decimales. */
  monthlyPrice: string
  configured: boolean
  state: WhatsappState
  phone: string | null
  name: string | null
}

type Reply = { connection: WhatsappConnection }
const options = { credentials: 'include' as const }

/** La empresa maneja su número en el panel; BVA, el de cualquier empresa en /admin. */
export const panelWhatsappBase = `${API_URL}/waha/connection`
export const adminWhatsappBase = (tenantId: string) => `${API_URL}/admin/tenants/${encodeURIComponent(tenantId)}/whatsapp`

export const fetchConnection = (base: string, signal: AbortSignal) => getJson<Reply>(base, { ...options, signal })

export const fetchQr = (base: string, signal: AbortSignal) => getJson<{ qr: string | null }>(`${base}/qr`, { ...options, signal })

/** Crear la sesión en WAHA puede tardar: más tiempo que una petición normal. */
export const startConnection = (base: string) => postJson(`${base}/start`, {}, { ...options, timeoutMs: 30_000 }) as Promise<Reply>

export const disconnectWhatsapp = (base: string) => postJson(`${base}/logout`, {}, { ...options, timeoutMs: 30_000 }) as Promise<Reply>

export const setPanelPurpose = (purpose: WhatsappPurpose) => patchJson(panelWhatsappBase, { purpose }, options) as Promise<Reply>

/** Solo /admin: activar, mensualidad o función del bot. */
export const setWhatsappService = (tenantId: string, changes: { enabled?: boolean; monthlyPrice?: number; purpose?: WhatsappPurpose }) =>
  putJson(adminWhatsappBase(tenantId), changes, options) as Promise<Reply>
