/** Gráficas del inicio del panel de la empresa a partir de sus indicadores (funciones puras). */
import { crm, panel } from '../content/es'
import type { DayPoint, TenantStats } from '../services/crmService'
import type { LineSeries } from '../components/ui/line-chart'
import type { ShareItem } from '../components/ui/share-bar'

const text = crm.stats

const SHORT_DAY = new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'short', timeZone: 'UTC' })
/** «9 dic.» para una fecha AAAA-MM-DD (sin correrla por la zona horaria del navegador). */
export const shortDay = (key: string) => SHORT_DAY.format(new Date(`${key}T00:00:00Z`))

export type DayChart = { id: string; title: string; empty: string; labels: string[]; series: LineSeries[]; money?: boolean }
export type StatusChart = { id: string; title: string; unit: string; empty: string; items: ShareItem[] }

/** Estados con su color de estado (ganado = bien, perdido = mal); el resto va con los colores de serie. */
const TONE: Partial<Record<string, ShareItem['tone']>> = {
  won: 'good', completed: 'good', delivered: 'good',
  lost: 'bad', cancelled: 'bad', no_show: 'bad', refunded: 'warn',
}
const toItems = (counts: Record<string, number>, labels: Record<string, string>): ShareItem[] =>
  Object.entries(counts).map(([id, value]) => ({ id, label: labels[id] ?? id, value, tone: TONE[id] }))

const dayChart = (id: string, title: string, name: string, empty: string, points: DayPoint[], money = false): DayChart => ({
  id, title, empty, money, labels: points.map((p) => p.day), series: [{ id, name, values: points.map((p) => p.value) }],
})

/** Gráficas del inicio: solo las de los módulos activos y las que el servidor ya envía. */
export function tenantCharts(stats: TenantStats): { lines: DayChart[]; shares: StatusChart[] } {
  const lines = [
    stats.visits && dayChart('visits', text.visits, text.visitsName, text.noVisits, stats.visits.byDay),
    stats.commerce?.salesByDay && dayChart('sales', text.sales, text.salesName, text.noSales, stats.commerce.salesByDay, true),
    stats.appointments?.byDay && dayChart('agenda', text.agenda, text.agendaName, text.noAgenda, stats.appointments.byDay),
  ].filter((c): c is DayChart => Boolean(c))
  const shares = [
    stats.requests.byStatus && { id: 'requests', title: text.requestsByStatus, unit: text.requestsUnit, empty: text.noRequests, items: toItems(stats.requests.byStatus, panel.requests.statuses) },
    stats.crm?.leadsByStatus && { id: 'leads', title: text.leadsByStatus, unit: text.leadsUnit, empty: text.noLeads, items: toItems(stats.crm.leadsByStatus, crm.values) },
    stats.commerce?.ordersByStatus && { id: 'orders', title: text.ordersByStatus, unit: text.ordersUnit, empty: text.noOrders, items: toItems(stats.commerce.ordersByStatus, crm.values) },
    stats.appointments?.byStatus && {
      id: 'appointments', title: text.appointmentsByStatus, unit: text.appointmentsUnit, empty: text.noAppointments,
      items: toItems(stats.appointments.byStatus, { ...crm.values, ...crm.feminineValues }),
    },
  ].filter((c): c is StatusChart => Boolean(c))
  return { lines, shares }
}
