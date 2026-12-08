import { effect, signal } from '@angular/core'
import { crm } from '../content/es'
import { fetchStats, type TenantStats } from '../services/crmService'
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

/** Indicadores del inicio del panel (GET /tenant/stats). */
export function useTenantStats() {
  const data = signal<TenantStats | null>(null)
  const error = signal(false)
  const tick = signal(0)
  effect((onCleanup) => {
    tick()
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    error.set(false)
    fetchStats(controller.signal)
      .then((value) => data.set(value))
      .catch(() => !controller.signal.aborted && error.set(true))
  })
  return { data: data.asReadonly(), error: error.asReadonly(), loading: () => !data() && !error(), reload: () => tick.update((n) => n + 1) }
}
