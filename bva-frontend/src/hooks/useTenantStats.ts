import { useCallback, useEffect, useState } from 'react'
import { crm, panel } from '../content/es'
import { fetchStats, type DayPoint, type TenantStats } from '../services/crmService'
import type { LineSeries } from '../components/ui/LineChart'
import type { ShareItem } from '../components/ui/ShareBar'
import { day, money, percent } from '../utils/crm'

const { stats: text } = crm

/** Cifras de los módulos activos, listas para mostrar en tarjetas. */
export function statTiles(stats: TenantStats): { label: string; value: string }[] {
  const { crm: clients, appointments, tourism, commerce, receivables, logistics, whatsapp } = stats
  const tile = (label: string, value: string | number) => ({ label, value: String(value) })
  return [
    ...(clients ? [tile(text.customers, clients.customers), tile(text.openLeads, clients.openLeads), tile(text.newRequests, clients.newRequests)] : []),
    ...(appointments ? [tile(text.today, appointments.today), tile(text.nextWeek, appointments.nextWeek)] : []),
    ...(tourism ? [tile(text.occupancy, percent(tourism.occupancyRate)), tile(text.arrivals, tourism.arrivalsToday)] : []),
    ...(commerce ? [tile(text.monthSales, money(commerce.monthSales)), tile(text.monthOrders, commerce.monthOrders), tile(text.lowStock, commerce.lowStock)] : []),
    ...(receivables ? [tile(text.overdue, receivables.overdue), tile(text.overdueBalance, money(receivables.overdueBalance))] : []),
    ...(logistics ? [tile(text.dispatches, logistics.dispatchesToday)] : []),
    ...(whatsapp ? [tile(text.whatsappToAttend, whatsapp.toAttend)] : []),
  ]
}

/** Barras de solicitudes por semana, con su altura relativa a la semana con más. */
export function weekBars(weeks: TenantStats['requests']['weeks']) {
  const top = Math.max(1, ...weeks.map((w) => w.count))
  return weeks.map((w) => ({ ...w, label: text.week(day(w.from), w.count), height: Math.round((w.count / top) * 100) }))
}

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

/** Indicadores del inicio del panel (GET /tenant/stats). */
export function useTenantStats() {
  const [data, setData] = useState<TenantStats | null>(null)
  const [error, setError] = useState(false)
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    setError(false)
    fetchStats(controller.signal)
      .then((value) => setData(value))
      .catch(() => !controller.signal.aborted && setError(true))
    return () => controller.abort()
  }, [tick])
  const reload = useCallback(() => setTick((n) => n + 1), [])
  return { data, error, loading: !data && !error, reload }
}
