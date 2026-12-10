import { Op } from 'sequelize'
import { PageVisit } from '../models/analytics.js'
import { Lead } from '../models/crm.js'
import { Order } from '../models/commerce.js'
import { ClientRequest, REQUEST_STATUSES } from '../models/platform.js'
import { Appointment } from '../models/serviceModule.js'
import { addDays, dayBounds, todayIn } from '../utils/tenantData.js'

/** Días hacia atrás que muestran las gráficas de visitas y ventas; días hacia adelante de la agenda. */
export const CHART_PAST_DAYS = 30
export const CHART_NEXT_DAYS = 14
/** Tope de filas que se leen para sumar en memoria (una empresa normal no llega ni cerca en 30 días). */
const ROW_CAP = 20_000

const LEAD_STATUSES = ['new', 'contacted', 'qualified', 'won', 'lost'] as const
const SALE_STATUSES = ['pending', 'paid', 'shipped', 'delivered', 'cancelled', 'refunded'] as const
const APPOINTMENT_STATUSES = ['scheduled', 'confirmed', 'completed', 'cancelled', 'no_show'] as const

export type DayPoint = { day: string; value: number }

/** Lista de días AAAA-MM-DD desde `from`, `length` días seguidos. */
export const dayRange = (from: string, length: number): string[] => Array.from({ length }, (_, i) => addDays(from, i))

/** Suma los valores por día y devuelve todos los días del rango, también los que quedaron en 0. */
export function fillDays(days: readonly string[], rows: readonly { day: string; value: number }[]): DayPoint[] {
  const totals = new Map(days.map((day) => [day, 0]))
  for (const row of rows) if (totals.has(row.day)) totals.set(row.day, totals.get(row.day)! + row.value)
  return days.map((day) => ({ day, value: Math.round(totals.get(day)! * 100) / 100 }))
}

/** Cuenta por estado, con todos los estados aunque estén en 0 y en su orden fijo. */
function byStatus<S extends string>(statuses: readonly S[], rows: readonly { status: string; count: number }[]): Record<S, number> {
  const result = Object.fromEntries(statuses.map((s) => [s, 0])) as Record<S, number>
  for (const row of rows) if (row.status in result) result[row.status as S] = Number(row.count)
  return result
}

/** Visitas a la página pública de la empresa en los últimos 30 días. */
export async function visitsByDay(tenantId: string, today: string): Promise<DayPoint[]> {
  const days = dayRange(addDays(today, -(CHART_PAST_DAYS - 1)), CHART_PAST_DAYS)
  const rows = await PageVisit.findAll({ attributes: ['day', 'views'], where: { tenantId, day: { [Op.between]: [days[0]!, today] } }, raw: true, limit: ROW_CAP })
  return fillDays(days, rows.map((r) => ({ day: String(r.day).slice(0, 10), value: Number(r.views) })))
}

export async function requestsByStatus(tenantId: string) {
  const rows = (await ClientRequest.count({ where: { tenantId }, group: ['status'] })) as unknown as { status: string; count: number }[]
  return byStatus(REQUEST_STATUSES, rows)
}

export async function leadsByStatus(tenantId: string) {
  const rows = (await Lead.count({ where: { tenantId }, group: ['status'] })) as unknown as { status: string; count: number }[]
  return byStatus(LEAD_STATUSES, rows)
}

type GroupRow = { status: string; count: number }

/** Pedidos creados en los últimos 30 días, por estado. */
export async function ordersByStatus(tenantId: string, today: string, timezone: string) {
  const start = dayBounds(addDays(today, -(CHART_PAST_DAYS - 1)), timezone).start
  const rows = (await Order.count({ where: { tenantId, createdAt: { [Op.gte]: start } }, group: ['status'] })) as unknown as GroupRow[]
  return byStatus(SALE_STATUSES, rows)
}

/** Citas de los últimos 30 días (ya pasadas o de hoy), por cómo terminaron. */
export async function appointmentsByStatus(tenantId: string, today: string, timezone: string) {
  const start = dayBounds(addDays(today, -(CHART_PAST_DAYS - 1)), timezone).start
  const end = dayBounds(today, timezone).end
  const rows = (await Appointment.count({ where: { tenantId, startsAt: { [Op.gte]: start, [Op.lt]: end } }, group: ['status'] })) as unknown as GroupRow[]
  return byStatus(APPOINTMENT_STATUSES, rows)
}

/** Ventas cobradas por día (en la zona horaria de la empresa) de los últimos 30 días. */
export async function salesByDay(tenantId: string, today: string, timezone: string, sold: readonly string[]): Promise<DayPoint[]> {
  const days = dayRange(addDays(today, -(CHART_PAST_DAYS - 1)), CHART_PAST_DAYS)
  const start = dayBounds(days[0]!, timezone).start
  const end = dayBounds(today, timezone).end
  const rows = await Order.findAll({
    attributes: ['createdAt', 'total'],
    where: { tenantId, status: [...sold], createdAt: { [Op.gte]: start, [Op.lt]: end } },
    raw: true,
    limit: ROW_CAP,
  })
  return fillDays(days, rows.map((r) => ({ day: todayIn(timezone, new Date(r.createdAt)), value: Number(r.total) })))
}

/** Citas confirmadas o pendientes de cada uno de los próximos 14 días (hoy incluido). */
export async function appointmentsByDay(tenantId: string, today: string, timezone: string): Promise<DayPoint[]> {
  const days = dayRange(today, CHART_NEXT_DAYS)
  const start = dayBounds(today, timezone).start
  const end = dayBounds(days.at(-1)!, timezone).end
  const rows = await Appointment.findAll({
    attributes: ['startsAt'],
    where: { tenantId, status: { [Op.notIn]: ['cancelled', 'no_show'] }, startsAt: { [Op.gte]: start, [Op.lt]: end } },
    raw: true,
    limit: ROW_CAP,
  })
  return fillDays(days, rows.map((r) => ({ day: todayIn(timezone, new Date(r.startsAt)), value: 1 })))
}
