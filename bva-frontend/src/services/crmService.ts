/** Red de los módulos del panel de empresas. La sesión viaja en la cookie HttpOnly. */
import { getJson, HttpError } from './httpClient'
import { API_URL } from './apiBase'
import type { CrmRow } from '../utils/crm'

const withCookie = { credentials: 'include' as const }

export type CrmPage = { items: CrmRow[]; total?: number; page?: number; pages?: number }

export const crmGet = <T>(path: string, signal?: AbortSignal) => getJson<T>(`${API_URL}${path}`, { ...withCookie, signal })

async function request(path: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 15000)
  try {
    const response = await fetch(`${API_URL}${path}`, { ...init, ...withCookie, signal: controller.signal })
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { error?: unknown; code?: unknown } | null
      throw new HttpError(`Error HTTP ${response.status}`, response.status, typeof body?.error === 'string' ? body.error.slice(0, 300) : null, typeof body?.code === 'string' ? body.code : null)
    }
    return response
  } finally {
    clearTimeout(timer)
  }
}

/** Crea, cambia o elimina. La API exige JSON en toda petición que cambie datos. */
export async function crmSend(method: 'POST' | 'PUT' | 'PATCH' | 'DELETE', path: string, body: Record<string, unknown> = {}): Promise<void> {
  await request(path, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
}

/** CSV de una lista con los filtros actuales. */
export async function crmCsv(path: string): Promise<Blob> {
  const separator = path.includes('?') ? '&' : '?'
  return (await request(`${path}${separator}format=csv`, { method: 'GET' })).blob()
}

export type DayPoint = { day: string; value: number }

export type TenantStats = {
  date: string
  requests: { weeks: { from: string; count: number }[]; byStatus?: Record<string, number> }
  /** Visitas a la página pública por día (últimos 30). */
  visits?: { byDay: DayPoint[] }
  crm?: { customers: number; openLeads: number; newRequests: number; leadsByStatus?: Record<string, number> }
  /** `byDay`: citas de hoy y los próximos 13 días. */
  appointments?: { today: number; nextWeek: number; byDay?: DayPoint[]; byStatus?: Record<string, number> }
  tourism?: { occupancyRate: number; arrivalsToday: number }
  commerce?: { monthSales: string; monthOrders: number; lowStock: number; salesByDay?: DayPoint[]; ordersByStatus?: Record<string, number> }
  receivables?: { overdue: number; overdueBalance: string }
  logistics?: { dispatchesToday: number }
  /** Con agentes de IA: mensajes de WhatsApp que el bot no respondió y nadie atendió. */
  whatsapp?: { toAttend: number }
}

export const fetchStats = async (signal?: AbortSignal) => (await crmGet<{ stats: TenantStats }>('/tenant/stats', signal)).stats
