import { getJson, postJson } from './httpClient'
import { API_URL } from './apiBase'

/** Finanzas y estado del sistema del panel de super administrador (cookie HttpOnly). */
const withCookie = { credentials: 'include' as const }
const base = `${API_URL}/admin`

export type AgingBucket = '1-5' | '6-30' | '31-60' | '61-90' | '90+'
export type FinanceCurrency = {
  currency: string
  mrr: string
  arr: string
  arpa: string
  receivable: string
  history: { month: string; mrr: string; active: number; added: number; cancelled: number; churnPercent: number | null }[]
  aging: { bucket: AgingBucket; count: number; amount: string }[]
  overdue: { subscriptionId: string | number; tenantId: string | number; tenantName: string | null; plan: 'starter' | 'growth' | 'pro'; days: number; amount: string }[]
  pendingPayments: { count: number; total: string; oldestDays: number }
}
export type SystemCheck = { id: 'database' | 'migrations' | 'smtp' | 'ai' | 'n8n' | 'waha'; state: 'ok' | 'off' | 'error'; detail: string; ms?: number }
export type SystemStatus = {
  checks: SystemCheck[]
  runtime: { node: string; uptimeMinutes: number; memoryMb: number; environment: 'production' | 'development' }
}

export const fetchFinance = (signal?: AbortSignal) => getJson<{ currencies: FinanceCurrency[] }>(`${base}/finance`, { ...withCookie, signal })
export const fetchSystem = (signal?: AbortSignal) => getJson<SystemStatus>(`${base}/system`, { ...withCookie, signal })
export const sendSmtpTest = async () => (await postJson(`${base}/system/smtp-test`, {}, withCookie)) as { ok: boolean; to: string }
