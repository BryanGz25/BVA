import { getJson, patchJson } from './httpClient'
import { API_URL } from './apiBase'
import type { Id } from './adminTenantService'

export type InvoiceStatus = 'pending' | 'reviewed' | 'discarded'

/** Factura que n8n leyó del buzón de BVA. En un PDF los datos pueden venir vacíos (null). */
export type ReceivedInvoice = {
  id: Id
  format: 'xml' | 'pdf'
  issuer: string | null
  taxId: string | null
  number: string | null
  issuedAt: string | null
  total: string | null
  currency: string | null
  status: InvoiceStatus
  receivedAt: string
  reviewer: string | null
  reviewedAt: string | null
  /** En la lista solo se dice si hay texto; el texto viene en el detalle. */
  hasText?: boolean
  text?: string | null
}

const options = { credentials: 'include' as const }
const base = `${API_URL}/platform/invoices`
const one = (id: Id) => `${base}/${encodeURIComponent(String(id))}`

/** `status` vacío = todas. */
export function fetchReceivedInvoices(status: InvoiceStatus | '', page: number, signal: AbortSignal) {
  const query = new URLSearchParams({ page: String(page), limit: '20', ...(status ? { status } : {}) })
  return getJson<{ items: ReceivedInvoice[]; pages: number }>(`${base}?${query}`, { ...options, signal })
}

export const fetchReceivedInvoice = (id: Id) =>
  getJson<{ invoice: ReceivedInvoice }>(one(id), options).then((r) => r.invoice)

export const reviewReceivedInvoice = (id: Id, status: InvoiceStatus) =>
  patchJson(one(id), { status }, options)
