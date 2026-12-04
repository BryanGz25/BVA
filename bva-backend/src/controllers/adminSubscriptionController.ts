import type { Request, Response } from 'express'
import { Op, type Transaction, type WhereOptions } from 'sequelize'
import { Subscription, SubscriptionPayment, Tenant } from '../models/index.js'
import { addCycle, dueWhere, lastMonths, paymentView, revenueReport, subscriptionView } from '../services/billingService.js'
import { HttpError } from '../utils/httpError.js'
import { auditedWrite, paged } from '../utils/tenantData.js'
import { defined, validated, validatedQuery } from '../middlewares/validateRequest.js'
import type {
  newPaymentSchema, newSubscriptionSchema, paymentListSchema, paymentResolutionSchema, subscriptionChangesSchema, subscriptionListSchema,
} from '../validators/subscriptions.js'

const MAX_ROWS = 20_000
const ONE_ACTIVE = 'La empresa ya tiene una suscripción sin cancelar'

const withTenant = [{ model: Tenant, attributes: ['name'] }]
const tenantName = (row: unknown) => (row as { Tenant?: { name: string } | null }).Tenant?.name ?? null
const adminSubscription = (s: Subscription) => ({ ...subscriptionView(s), tenantId: s.tenantId, tenant: tenantName(s) })
const adminPayment = (p: SubscriptionPayment) => ({ ...paymentView(p), tenantId: p.tenantId, tenant: tenantName(p) })

/** Filtros comunes: empresa y estado (ya validados). */
const listWhere = ({ tenantId, status }: { tenantId?: string; status?: string }): WhereOptions => ({
  ...(tenantId ? { tenantId } : {}),
  ...(status ? { status } : {}),
})

/** GET /api/admin/subscriptions?tenantId=&status=&due=grace|expired&page= */
export async function listSubscriptions(_req: Request, res: Response): Promise<void> {
  const { limit, offset, page, due, ...rest } = validatedQuery<typeof subscriptionListSchema>(res)
  const filters = listWhere(rest)
  const { rows, count } = await Subscription.findAndCountAll({
    where: due ? { [Op.and]: [filters, dueWhere(due)] } : filters, include: withTenant, order: [['currentPeriodEnd', 'ASC'], ['id', 'ASC']], limit, offset,
  })
  res.json(paged(rows.map(adminSubscription), count, page, limit))
}

/** Bloquea la fila de la empresa: dos altas a la vez no dejan dos suscripciones vigentes. */
async function assertNoLive(tenantId: string | number, transaction: Transaction, exceptId?: string | number): Promise<void> {
  await Tenant.findByPk(tenantId, { transaction, lock: transaction.LOCK.UPDATE })
  const where = { tenantId, status: { [Op.ne]: 'cancelled' }, ...(exceptId ? { id: { [Op.ne]: exceptId } } : {}) }
  if (await Subscription.count({ where, transaction })) throw new HttpError(409, ONE_ACTIVE)
}

/** POST /api/admin/subscriptions { tenantId, plan, price, currentPeriodStart, currentPeriodEnd, ... } */
export async function createSubscription(req: Request, res: Response): Promise<void> {
  const { tenantId, ...values } = validated<typeof newSubscriptionSchema>(res)
  const tenant = await Tenant.findByPk(tenantId)
  if (!tenant) throw new HttpError(404, 'Empresa no encontrada')
  const data = defined(values)
  // El esquema ya exige plan, precio y periodo.
  const { plan, price, currentPeriodStart, currentPeriodEnd } = data as Required<typeof data>
  const row = await auditedWrite(req, async (transaction) => {
    if (data.status !== 'cancelled') await assertNoLive(tenant.id, transaction)
    const created = await Subscription.create(
      { ...data, tenantId: tenant.id, plan, price, currentPeriodStart, currentPeriodEnd, cancelledAt: data.status === 'cancelled' ? new Date() : null },
      { transaction },
    )
    return {
      result: created,
      entry: { action: 'subscription.create', tenantId: tenant.id, entityType: 'subscription', entityId: created.id, metadata: data },
    }
  })
  res.status(201).json({ subscription: { ...subscriptionView(row), tenantId: row.tenantId, tenant: tenant.name } })
}

async function findSubscription(id: unknown, transaction?: Transaction): Promise<Subscription> {
  const row = await Subscription.findByPk(String(id), { transaction })
  if (!row) throw new HttpError(404, 'Suscripción no encontrada')
  return row
}

/** PATCH /api/admin/subscriptions/:id — plan, precio, estado o periodo. Cancelar guarda la fecha. */
export async function updateSubscription(req: Request, res: Response): Promise<void> {
  const changes = defined(validated<typeof subscriptionChangesSchema>(res))
  const row = await auditedWrite(req, async (transaction) => {
    const subscription = await findSubscription(req.params.id, transaction)
    const before = subscriptionView(subscription)
    if (changes.status && changes.status !== 'cancelled' && subscription.status === 'cancelled') {
      await assertNoLive(subscription.tenantId, transaction, subscription.id)
    }
    const cancelledAt = changes.status === undefined ? subscription.cancelledAt : changes.status === 'cancelled' ? (subscription.cancelledAt ?? new Date()) : null
    await subscription.update({ ...changes, cancelledAt }, { transaction })
    return {
      result: subscription,
      entry: { action: 'subscription.update', tenantId: subscription.tenantId, entityType: 'subscription', entityId: subscription.id, metadata: { before, changes } },
    }
  })
  res.json({ subscription: { ...subscriptionView(row), tenantId: row.tenantId } })
}

/** Avanza el periodo un ciclo y deja la suscripción al día. */
async function renew(subscription: Subscription, transaction: Transaction): Promise<void> {
  if (subscription.status === 'cancelled') throw new HttpError(409, 'La suscripción está cancelada')
  const start = subscription.currentPeriodEnd
  await subscription.update(
    { currentPeriodStart: start, currentPeriodEnd: addCycle(start, subscription.billingCycle), status: 'active' },
    { transaction },
  )
}

/**
 * POST /api/admin/subscriptions/:id/payments { amount, method, status?, paidOn?, reference?, renew? }
 * Con `renew` (solo pagos recibidos) la suscripción pasa al siguiente periodo y queda activa.
 */
export async function registerSubscriptionPayment(req: Request, res: Response): Promise<void> {
  const { amount, method, status, paidOn, reference, renew: renews } = validated<typeof newPaymentSchema>(res)
  const payment = await auditedWrite(
    req,
    async (transaction) => {
      const subscription = await findSubscription(req.params.id, transaction)
      const created = await SubscriptionPayment.create(
        { tenantId: subscription.tenantId, subscriptionId: subscription.id, amount, currency: subscription.currency, method, status, paidOn, reference, recordedBy: req.user!.id },
        { transaction },
      )
      if (renews) await renew(subscription, transaction)
      return {
        result: created,
        entry: { action: 'subscription.payment.create', tenantId: subscription.tenantId, entityType: 'subscription_payment', entityId: created.id, metadata: { amount, method, status, renews } },
      }
    },
    'Ese comprobante ya está registrado en esta suscripción',
  )
  res.status(201).json({ payment: paymentView(payment) })
}

/** GET /api/admin/payments?tenantId=&status=&page= */
export async function listPayments(_req: Request, res: Response): Promise<void> {
  const { limit, offset, page, ...rest } = validatedQuery<typeof paymentListSchema>(res)
  const { rows, count } = await SubscriptionPayment.findAndCountAll({
    where: listWhere(rest), include: withTenant, order: [['paidOn', 'DESC'], ['id', 'DESC']], limit, offset,
  })
  res.json(paged(rows.map(adminPayment), count, page, limit))
}

/** PATCH /api/admin/payments/:id { status: paid | rejected, renew? } — resuelve un pago pendiente. */
export async function updatePayment(req: Request, res: Response): Promise<void> {
  const { status, renew: renews } = validated<typeof paymentResolutionSchema>(res)
  const payment = await auditedWrite(req, async (transaction) => {
    const row = await SubscriptionPayment.findByPk(String(req.params.id), { transaction })
    if (!row) throw new HttpError(404, 'Pago no encontrado')
    // UPDATE condicional: dos confirmaciones a la vez no renuevan dos periodos.
    const [affected] = await SubscriptionPayment.update({ status }, { where: { id: row.id, status: 'pending' }, transaction })
    if (affected !== 1) throw new HttpError(409, 'Solo se resuelven pagos pendientes')
    if (renews) await renew(await findSubscription(String(row.subscriptionId), transaction), transaction)
    await row.reload({ transaction })
    return {
      result: row,
      entry: { action: 'subscription.payment.update', tenantId: row.tenantId, entityType: 'subscription_payment', entityId: row.id, metadata: { status, renews } },
    }
  })
  res.json({ payment: paymentView(payment) })
}

/** GET /api/admin/revenue — ingreso recurrente, cobrado por mes (6 meses) y pendiente. */
export async function revenue(_req: Request, res: Response): Promise<void> {
  const since = `${lastMonths(6)[0]}-01`
  const [subscriptions, payments] = await Promise.all([
    Subscription.findAll({ limit: MAX_ROWS }),
    SubscriptionPayment.findAll({ where: { [Op.or]: [{ status: 'pending' }, { paidOn: { [Op.gte]: since } }] }, limit: MAX_ROWS }),
  ])
  res.json({ currencies: revenueReport(subscriptions, payments) })
}
