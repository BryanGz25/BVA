import type { Request, Response } from 'express'
import { Op } from 'sequelize'
import { Customer, Lead } from '../models/crm.js'
import { Order, Product } from '../models/commerce.js'
import { Dispatch } from '../models/logistics.js'
import { ClientRequest, TenantModule } from '../models/platform.js'
import { Receivable } from '../models/receivables.js'
import { Appointment } from '../models/serviceModule.js'
import { Booking } from '../models/tourism.js'
import { Tenant } from '../models/Tenant.js'
import { addDays, dayBounds, tenantActor, todayIn } from '../utils/tenantData.js'
import { SOLD } from './orderController.js'
import { LOW_STOCK_DEFAULT } from '../validators/commerce.js'
import { occupancyFor } from '../services/tourism.js'
import { WahaMessage } from '../models/waha.js'
import { toAttendWhere } from './wahaMessageController.js'
import { appointmentsByDay, appointmentsByStatus, leadsByStatus, ordersByStatus, requestsByStatus, salesByDay, visitsByDay } from '../services/tenantCharts.js'

const WEEKS = 8
const DAY_MS = 86_400_000

/** Solicitudes recibidas en cada una de las últimas semanas (la última termina hoy). */
function weeklyRequests(tenantId: string, today: string, timezone: string) {
  const weeks = Array.from({ length: WEEKS }, (_, i) => addDays(today, -7 * (WEEKS - i) + 1))
  return Promise.all(
    weeks.map(async (from) => {
      const { start } = dayBounds(from, timezone)
      const end = new Date(start.getTime() + 7 * DAY_MS)
      return { from, count: await ClientRequest.count({ where: { tenantId, createdAt: { [Op.gte]: start, [Op.lt]: end } } }) }
    }),
  )
}

async function crmStats(tenantId: string) {
  const [customers, openLeads, newRequests, leadStatuses] = await Promise.all([
    Customer.count({ where: { tenantId, isActive: true } }),
    Lead.count({ where: { tenantId, status: ['new', 'contacted', 'qualified'] } }),
    ClientRequest.count({ where: { tenantId, status: 'new' } }),
    leadsByStatus(tenantId),
  ])
  return { customers, openLeads, newRequests, leadsByStatus: leadStatuses }
}

async function agendaStats(tenantId: string, today: string, timezone: string) {
  const start = dayBounds(today, timezone).start
  const active = { tenantId, status: { [Op.notIn]: ['cancelled', 'no_show'] } }
  const between = (days: number) => Appointment.count({ where: { ...active, startsAt: { [Op.gte]: start, [Op.lt]: new Date(start.getTime() + days * DAY_MS) } } })
  const [todayCount, nextWeek, byDay, statuses] = await Promise.all([
    between(1),
    between(7),
    appointmentsByDay(tenantId, today, timezone),
    appointmentsByStatus(tenantId, today, timezone),
  ])
  return { today: todayCount, nextWeek, byDay, byStatus: statuses }
}

async function tourismStats(tenantId: string, today: string) {
  const [occupancy, arrivalsToday] = await Promise.all([
    occupancyFor(tenantId, today, addDays(today, 30)),
    Booking.count({ where: { tenantId, checkIn: today, status: { [Op.ne]: 'cancelled' } } }),
  ])
  return { occupancyRate: occupancy.rate, bookedNights: occupancy.bookedNights, availableNights: occupancy.availableNights, arrivalsToday }
}

/** Comercio incluye ventas, inventario, cobros y logística. */
async function commerceStats(tenantId: string, today: string, timezone: string) {
  const { start, end } = dayBounds(today, timezone)
  const monthStart = dayBounds(`${today.slice(0, 7)}-01`, timezone).start
  const sold = { tenantId, status: SOLD, createdAt: { [Op.gte]: monthStart, [Op.lt]: end } }
  const overdue = { tenantId, status: ['open', 'partial'], dueDate: { [Op.lt]: today } }
  const [total, monthOrders, lowStock, overdueCount, amount, paid, dispatchesToday, salesDays, orderStatuses] = await Promise.all([
    Order.sum('total', { where: sold }),
    Order.count({ where: sold }),
    Product.count({ where: { tenantId, isActive: true, stock: { [Op.lte]: LOW_STOCK_DEFAULT } } }),
    Receivable.count({ where: overdue }),
    Receivable.sum('amount', { where: overdue }),
    Receivable.sum('paidAmount', { where: overdue }),
    Dispatch.count({ where: { tenantId, scheduledFor: { [Op.gte]: start, [Op.lt]: end }, status: { [Op.ne]: 'cancelled' } } }),
    salesByDay(tenantId, today, timezone, SOLD),
    ordersByStatus(tenantId, today, timezone),
  ])
  return {
    commerce: { monthSales: Number(total ?? 0).toFixed(2), monthOrders, lowStock, salesByDay: salesDays, ordersByStatus: orderStatuses },
    receivables: { overdue: overdueCount, overdueBalance: (Number(amount ?? 0) - Number(paid ?? 0)).toFixed(2) },
    logistics: { dispatchesToday },
  }
}

/**
 * GET /api/tenant/stats — indicadores del inicio del panel. Solo cifras (sin datos personales) y
 * solo de los módulos que la empresa tiene activos.
 */
export async function tenantStats(req: Request, res: Response): Promise<void> {
  const { tenantId } = tenantActor(req)
  const modules = await TenantModule.enabledKeys(tenantId)
  const timezone = (await Tenant.findByPk(tenantId, { attributes: ['timezone'] }))?.timezone ?? 'America/Costa_Rica'
  const today = todayIn(timezone)
  const has = (key: string) => modules.includes(key)
  const stats = {
    date: today,
    requests: { weeks: await weeklyRequests(tenantId, today, timezone), byStatus: await requestsByStatus(tenantId) },
    visits: { byDay: await visitsByDay(tenantId, today) },
    ...(has('crm') ? { crm: await crmStats(tenantId) } : {}),
    ...(has('appointments') ? { appointments: await agendaStats(tenantId, today, timezone) } : {}),
    ...(has('tourism') ? { tourism: await tourismStats(tenantId, today) } : {}),
    ...(has('commerce') ? await commerceStats(tenantId, today, timezone) : {}),
    // WhatsApp va con los agentes de IA: mensajes que el bot no respondió y nadie atendió.
    ...(has('ai_agents') ? { whatsapp: { toAttend: await WahaMessage.count({ where: toAttendWhere(tenantId) }) } } : {}),
  }
  res.json({ modules, stats })
}
