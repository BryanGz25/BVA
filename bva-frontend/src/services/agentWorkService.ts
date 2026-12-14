import { getJson, patchJson, postJson } from './httpClient'
import { API_URL } from './apiBase'
import type { AgentRunView } from './tenantPanelService'

/**
 * Sección de cada agente en el panel: su historial, las acciones reales con un resultado (WhatsApp,
 * borradores, reportes en Archivos, factura, rutas) y las facturas de proveedores registradas.
 */
const withCookie = { credentials: 'include' as const }
const segment = (id: string) => encodeURIComponent(id)

export type AgentActionKind = 'whatsapp' | 'social_drafts' | 'report_file' | 'restock_file' | 'supplier_invoice' | 'assign_dispatches'

/** Algo ya hecho con un resultado: el mensaje n.º `itemKey` enviado, los borradores creados… */
export type RunActionView = { id: string; runId: string; action: AgentActionKind; itemKey: string; mode: string; ref: string | null; createdAt: string }

export type ActionOutcome = {
  action: AgentActionKind
  itemKey: string
  mode: 'sent' | 'link' | 'created' | 'updated'
  /** Enlace de WhatsApp con el texto listo, cuando el cliente no tiene chat con la empresa. */
  url?: string
  ref?: string | null
  count?: number
}

export const fetchAgentRunsOf = async (agent: string, signal?: AbortSignal) =>
  (await getJson<{ runs: AgentRunView[] }>(`${API_URL}/agent-runs?agent=${encodeURIComponent(agent)}&limit=15`, { ...withCookie, signal })).runs

export const fetchRunActions = async (runId: string, signal?: AbortSignal) =>
  (await getJson<{ actions: RunActionView[] }>(`${API_URL}/agent-runs/${segment(runId)}/actions`, { ...withCookie, signal })).actions

export const performRunAction = async (runId: string, body: { action: AgentActionKind; item?: string; phone?: string }) =>
  (await postJson(`${API_URL}/agent-runs/${segment(runId)}/actions`, body, withCookie)) as { result: ActionOutcome; actions: RunActionView[] }

export type SupplierInvoiceView = {
  id: string
  runId: string | null
  supplier: string
  supplierId: string | null
  number: string | null
  issuedOn: string | null
  currency: string
  subtotal: string
  tax: string
  total: string
  status: 'pending' | 'approved' | 'rejected'
  createdAt: string
}

export const fetchSupplierInvoices = async (signal?: AbortSignal) =>
  (await getJson<{ invoices: SupplierInvoiceView[] }>(`${API_URL}/supplier-invoices`, { ...withCookie, signal })).invoices

export const reviewSupplierInvoice = async (id: string, status: 'approved' | 'rejected') =>
  ((await patchJson(`${API_URL}/supplier-invoices/${segment(id)}`, { status }, withCookie)) as { invoice: SupplierInvoiceView }).invoice
