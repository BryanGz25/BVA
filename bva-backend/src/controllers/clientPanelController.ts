import type { Request, Response } from 'express'
import { Op } from 'sequelize'
import {
  AiAgent,
  Appointment,
  Booking,
  Campaign,
  Customer,
  Lead,
  Order,
  Product,
  Property,
  Subscription,
  Tenant,
  User,
} from '../models/index.js'
import { TenantModule } from '../models/platform.js'
import type { Id } from '../models/shared.js'
import { HttpError } from '../utils/httpError.js'

/** Prospectos que siguen en juego (aún no se ganan ni se pierden). */
export const OPEN_LEAD_STATUSES = ['new', 'contacted', 'qualified'] as const
/** Pedidos que ya generaron ingreso. */
export const SOLD_ORDER_STATUSES = ['paid', 'shipped', 'delivered'] as const
/** Existencias en o bajo este número se marcan para reponer. */
export const LOW_STOCK = 5

const money = (value: unknown) => Math.round(Number(value ?? 0))

/** Empresa de la sesión. Solo usuarios de empresa; el super administrador usa su propio panel. */
export function tenantOf(req: Request): Id {
  if (req.user?.kind !== 'user' || !req.user.tenantId) throw new HttpError(401, 'Inicie sesión para continuar')
  return req.user.tenantId
}

/** Inicio del mes en curso y del siguiente (para "este mes"). */
function monthRange(now = new Date()) {
  return {
    start: new Date(now.getFullYear(), now.getMonth(), 1),
    end: new Date(now.getFullYear(), now.getMonth() + 1, 1),
  }
}

const today = (now = new Date()) => now.toISOString().slice(0, 10)

/** Cifras clave de cada módulo. Solo se calculan las de los módulos habilitados. */
const SUMMARIES: Record<string, (tenantId: Id) => Promise<Record<string, number>>> = {
  async crm(tenantId) {
    const open = { tenantId, status: { [Op.in]: [...OPEN_LEAD_STATUSES] } }
    const { start, end } = monthRange()
    const [customers, openLeads, pipeline, wonThisMonth] = await Promise.all([
      Customer.count({ where: { tenantId, isActive: true } }),
      Lead.count({ where: open }),
      Lead.sum('estimatedValue', { where: open }),
      Lead.count({ where: { tenantId, status: 'won', updatedAt: { [Op.gte]: start, [Op.lt]: end } } }),
    ])
    return { customers, openLeads, pipeline: money(pipeline), wonThisMonth }
  },

  async appointments(tenantId) {
    const now = new Date()
    const { start, end } = monthRange(now)
    const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const dayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
    const active = { [Op.in]: ['scheduled', 'confirmed'] }
    const [upcoming, todayCount, revenue] = await Promise.all([
      Appointment.count({ where: { tenantId, status: active, startsAt: { [Op.gte]: now } } }),
      Appointment.count({ where: { tenantId, status: active, startsAt: { [Op.gte]: dayStart, [Op.lt]: dayEnd } } }),
      Appointment.sum('price', { where: { tenantId, status: 'completed', startsAt: { [Op.gte]: start, [Op.lt]: end } } }),
    ])
    return { upcoming, today: todayCount, revenueThisMonth: money(revenue) }
  },

  async tourism(tenantId) {
    const { start, end } = monthRange()
    const [properties, arrivals, revenue] = await Promise.all([
      Property.count({ where: { tenantId, isActive: true } }),
      Booking.count({ where: { tenantId, status: { [Op.in]: ['pending', 'confirmed'] }, checkIn: { [Op.gte]: today() } } }),
      Booking.sum('totalAmount', {
        where: {
          tenantId,
          status: { [Op.ne]: 'cancelled' },
          checkIn: { [Op.gte]: today(start), [Op.lt]: today(end) },
        },
      }),
    ])
    return { properties, arrivals, revenueThisMonth: money(revenue) }
  },

  async commerce(tenantId) {
    const { start, end } = monthRange()
    const [products, lowStock, toDispatch, sales] = await Promise.all([
      Product.count({ where: { tenantId, isActive: true } }),
      Product.count({ where: { tenantId, isActive: true, stock: { [Op.lte]: LOW_STOCK } } }),
      Order.count({ where: { tenantId, status: { [Op.in]: ['pending', 'paid'] } } }),
      Order.sum('total', {
        where: { tenantId, status: { [Op.in]: [...SOLD_ORDER_STATUSES] }, paidAt: { [Op.gte]: start, [Op.lt]: end } },
      }),
    ])
    return { products, lowStock, toDispatch, salesThisMonth: money(sales) }
  },

  async campaigns(tenantId) {
    return { live: (await Campaign.visibleFor(tenantId)).length }
  },

  async ai_agents(tenantId) {
    return { active: await AiAgent.count({ where: { tenantId, status: 'active' } }) }
  },
}

/**
 * GET /api/tenant/overview — todo lo que el panel del cliente necesita para arrancar:
 * su empresa, quién entró, los módulos que BVA le habilitó, su suscripción y las cifras de cada módulo.
 */
export async function overview(req: Request, res: Response): Promise<void> {
  const tenantId = tenantOf(req)
  const [tenant, user, modules, subscription] = await Promise.all([
    Tenant.findByPk(tenantId),
    User.findPublicById(tenantId, req.user!.id),
    TenantModule.enabledKeys(tenantId),
    Subscription.findOne({ where: { tenantId }, order: [['currentPeriodEnd', 'DESC']] }),
  ])
  if (!tenant || !user) throw new HttpError(404, 'Empresa no encontrada')

  const summaries = await Promise.all(
    modules.filter((key) => SUMMARIES[key]).map(async (key) => [key, await SUMMARIES[key](tenantId)] as const),
  )

  res.json({
    tenant: {
      name: tenant.name,
      slug: tenant.slug,
      industry: tenant.industry,
      primaryColor: tenant.primaryColor,
      logoUrl: tenant.logoUrl,
      status: tenant.status,
    },
    user: { fullName: user.fullName, email: user.email, role: user.role },
    modules,
    subscription: subscription && {
      plan: subscription.plan,
      status: subscription.status,
      billingCycle: subscription.billingCycle,
      price: money(subscription.price),
      currentPeriodEnd: subscription.currentPeriodEnd,
    },
    summary: Object.fromEntries(summaries),
  })
}
