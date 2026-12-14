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

/* ---------- Trabajo automático ---------- */

/** Turno del horario: hora local de la empresa y qué días (0 = domingo) o qué día del mes. */
export type ScheduleSlot = { hour: number; minute: number; weekdays?: number[]; monthDay?: number }

export type AgentScheduleView = {
  code: string
  enabled: boolean
  /** Enviar por WhatsApp sin que nadie lo apriete (solo a clientes con chat). Apagado de entrada. */
  autoSend: boolean
  canAutoSend: boolean
  slot: ScheduleSlot
  nextRunAt: string | null
  lastAt: string | null
  lastStatus: 'ok' | 'revisar' | 'error' | 'skipped' | null
  lastNote: string | null
  lastRunId: string | null
}

export type AgentActivityView = { code: string; at: string; status: AgentScheduleView['lastStatus']; note: string | null; runId: string | null }

export const fetchAgentSchedules = async (signal?: AbortSignal) =>
  (await getJson<{ schedules: AgentScheduleView[] }>(`${API_URL}/agent-schedules`, { ...withCookie, signal })).schedules

export const updateAgentSchedule = async (code: string, changes: { enabled?: boolean; autoSend?: boolean }) =>
  ((await patchJson(`${API_URL}/agent-schedules/${segment(code)}`, changes, withCookie)) as { schedule: AgentScheduleView }).schedule

export const fetchAgentActivity = async (signal?: AbortSignal) =>
  (await getJson<{ activity: AgentActivityView[] }>(`${API_URL}/agent-schedules/activity`, { ...withCookie, signal })).activity

/* ───────────── Resultado del mes y «Pendiente de usted» ───────────── */

export type AgentMetric = { key: string; value: number; currency?: string }
export type PendingFollowUp = {
  id: string
  kind: 'remind' | 'confirm' | 'restock' | 'payroll'
  customerName: string
  attempts: number
  lastSentAt: string
  at: string | null
  phone: string | null
  /** Inventario: días que quedan (las unidades sugeridas vienen en `attempts`). */
  daysLeft?: number
  /** RR. HH.: aguinaldo estimado y días de vacaciones ganados. */
  amount?: number | null
  days?: number
}

/** Registra la factura electrónica de un proveedor desde su XML de Hacienda (se lee sin IA). */
export const uploadSupplierXml = async (xml: string) =>
  ((await postJson(`${API_URL}/supplier-invoices/xml`, { xml }, withCookie)) as { invoice: SupplierInvoiceView }).invoice

export const fetchAgentResults = async (code: string, signal?: AbortSignal) =>
  getJson<{ metrics: AgentMetric[]; pending: PendingFollowUp[] }>(`${API_URL}/agent-results/${segment(code)}`, { ...withCookie, signal })

export const remindFollowUp = async (id: string) =>
  (await postJson(`${API_URL}/agent-follow-ups/${segment(id)}/remind`, {}, withCookie)) as { mode: 'sent' | 'link'; url?: string }

export const settleFollowUp = async (id: string, outcome: 'yes' | 'no') => {
  await postJson(`${API_URL}/agent-follow-ups/${segment(id)}/outcome`, { outcome }, withCookie)
}
