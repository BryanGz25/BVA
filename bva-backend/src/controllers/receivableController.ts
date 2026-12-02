import type { Request, Response } from 'express'
import { Op } from 'sequelize'
import { Customer } from '../models/crm.js'
import { Order } from '../models/commerce.js'
import { Receivable, RECEIVABLE_STATUSES } from '../models/receivables.js'
import { Tenant } from '../models/Tenant.js'
import { findOwned, resolveCustomer } from '../services/ownedRecords.js'
import { csvLabel, sendCsv } from '../utils/csv.js'
import { HttpError } from '../utils/httpError.js'
import {
  decimal, auditedWrite, dayValue, entry, listParams, maskName, moneyValue, optionalRefId, paged, rangeWhere, searchWhere, tenantActor, todayIn,
  type TenantActor,
} from '../utils/tenantData.js'
import { bodyOf, text } from '../utils/validate.js'

/** Monto como se lee en pantalla (₡40 000,00), para los mensajes que ve la persona. */
const formatAmount = (value: number, currency: string) => new Intl.NumberFormat('es-CR', { style: 'currency', currency }).format(value)

const FILTERS = [...RECEIVABLE_STATUSES, 'overdue'] as const
const OPEN = ['open', 'partial'] as const

type Row = Receivable & { Customer?: Customer }
const view = (actor: TenantActor, r: Row, today: string) => ({
  id: r.id,
  number: r.number,
  customerId: r.customerId,
  customer: actor.seesPersonal ? (r.Customer?.fullName ?? null) : maskName(r.Customer?.fullName),
  orderId: r.orderId ?? null,
  issuedAt: r.issuedAt,
  dueDate: r.dueDate,
  amount: decimal(r.amount),
  paidAmount: decimal(r.paidAmount),
  balance: decimal(Number(r.amount) - Number(r.paidAmount ?? 0)),
  currency: r.currency,
  status: r.status,
  overdue: (OPEN as readonly string[]).includes(r.status) && r.dueDate < today,
})

const tenantToday = async (tenantId: string) => todayIn((await Tenant.findByPk(tenantId, { attributes: ['timezone'] }))?.timezone ?? 'America/Costa_Rica')

/** GET /api/receivables?q=&status=open|partial|paid|cancelled|overdue&from=&to=&format=csv */
export async function listReceivables(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const p = listParams(req, FILTERS)
  const today = await tenantToday(actor.tenantId)
  const where = {
    tenantId: actor.tenantId,
    ...(p.status === 'overdue' ? { status: [...OPEN], dueDate: { [Op.lt]: today } } : p.status ? { status: p.status } : {}),
    ...rangeWhere('issuedAt', p.from?.toISOString().slice(0, 10), p.to?.toISOString().slice(0, 10)),
    ...searchWhere(p.q, ['number']),
  }
  const { rows, count } = await Receivable.findAndCountAll({
    where, include: [{ model: Customer, attributes: ['id', 'fullName'] }], order: [['dueDate', 'ASC']], limit: p.limit, offset: p.offset,
  })
  const items = (rows as Row[]).map((r) => view(actor, r, today))
  if (p.csv) {
    return sendCsv(req, res, 'cuentas-por-cobrar', [
      { label: 'Factura', value: (r) => r.number },
      { label: 'Cliente', value: (r) => r.customer },
      { label: 'Emisión', value: (r) => r.issuedAt },
      { label: 'Vence', value: (r) => r.dueDate },
      { label: 'Monto', value: (r) => r.amount },
      { label: 'Pagado', value: (r) => r.paidAmount },
      { label: 'Saldo', value: (r) => r.balance },
      { label: 'Estado', value: (r) => csvLabel(r.overdue ? 'overdue' : r.status) },
    ], items)
  }
  res.json(paged(items, count, p.page, p.limit))
}

/** POST /api/receivables { customerId | customer, number, issuedAt, dueDate, amount, orderId? } */
export async function createReceivable(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const body = bodyOf(req)
  const number = text(body.number, 'Número de factura', 40)
  const issuedAt = dayValue(body.issuedAt, 'Emisión')
  const dueDate = dayValue(body.dueDate, 'Vencimiento')
  if (dueDate < issuedAt) throw new HttpError(400, 'El vencimiento no puede ser antes de la emisión')
  const amount = moneyValue(body.amount, 'Monto', { min: 0.01 })
  const orderId = optionalRefId(body.orderId, 'Pedido') ?? null
  const created = await auditedWrite(req, async (transaction) => {
    const customer = await resolveCustomer(actor, body, transaction)
    if (orderId) await findOwned(Order, actor.tenantId, orderId, 'Pedido', { transaction })
    const row = await Receivable.create({ tenantId: actor.tenantId, customerId: customer.id, orderId, number, issuedAt, dueDate, amount }, { transaction })
    return { result: row, entry: entry(actor, 'receivable.create', 'receivable', row.id, { number, amount }) }
  }, 'Ya hay una cuenta con ese número de factura')
  const full = await Receivable.findOne({ where: { id: created.id, tenantId: actor.tenantId }, include: [{ model: Customer, attributes: ['id', 'fullName'] }] })
  res.status(201).json({ receivable: view(actor, full as Row, await tenantToday(actor.tenantId)) })
}

/**
 * POST /api/receivables/:id/payments { amount } — registra un abono. La fila se bloquea para que
 * dos abonos simultáneos no superen el monto. Cada abono queda en la bitácora.
 */
export async function registerPayment(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const payment = moneyValue(bodyOf(req).amount, 'Abono', { min: 0.01 })
  const updated = await auditedWrite(req, async (transaction) => {
    const row = await findOwned(Receivable, actor.tenantId, req.params.id, 'Cuenta por cobrar', { transaction, lock: transaction.LOCK.UPDATE })
    if (!(OPEN as readonly string[]).includes(row.status)) throw new HttpError(409, 'Esta cuenta ya está cerrada')
    const paidCents = Math.round(Number(row.paidAmount ?? 0) * 100) + Math.round(Number(payment) * 100)
    const totalCents = Math.round(Number(row.amount) * 100)
    if (paidCents > totalCents) throw new HttpError(400, `El abono supera el saldo (${formatAmount((totalCents - paidCents) / 100 + Number(payment), row.currency)})`)
    await row.update({ paidAmount: (paidCents / 100).toFixed(2), status: paidCents === totalCents ? 'paid' : 'partial' }, { transaction })
    return { result: row, entry: entry(actor, 'receivable.payment', 'receivable', row.id, { amount: payment, paidAmount: row.paidAmount }) }
  })
  const full = await Receivable.findOne({ where: { id: updated.id, tenantId: actor.tenantId }, include: [{ model: Customer, attributes: ['id', 'fullName'] }] })
  res.json({ receivable: view(actor, full as Row, await tenantToday(actor.tenantId)) })
}

/** POST /api/receivables/:id/cancel — anular (solo owner o admin). */
export async function cancelReceivable(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  await auditedWrite(req, async (transaction) => {
    const row = await findOwned(Receivable, actor.tenantId, req.params.id, 'Cuenta por cobrar', { transaction, lock: transaction.LOCK.UPDATE })
    if (row.status === 'paid' || row.status === 'cancelled') throw new HttpError(409, 'Esta cuenta ya está cerrada')
    await row.update({ status: 'cancelled' }, { transaction })
    return { result: row, entry: entry(actor, 'receivable.cancel', 'receivable', row.id) }
  })
  res.status(204).end()
}
