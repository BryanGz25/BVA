import type { Request, Response } from 'express'
import { Customer } from '../models/crm.js'
import { Order, OrderItem, Product } from '../models/commerce.js'
import { findOwned, resolveCustomer } from '../services/ownedRecords.js'
import { assertPaymentMethod, moveOrderStock, nextOrderNumber, orderProducts } from '../services/commerce.js'
import { sendOrderMails } from '../services/orderMails.js'
import { csvLabel, sendCsv } from '../utils/csv.js'
import { HttpError } from '../utils/httpError.js'
import { decimal, auditedWrite, entry, maskName, paged, rangeWhere, searchWhere, tenantActor, type TenantActor } from '../utils/tenantData.js'
import { validated, validatedQuery } from '../middlewares/validateRequest.js'
import { ORDER_STATUSES as STATUSES, type newOrderSchema, type orderListSchema, type orderStatusSchema } from '../validators/commerce.js'

type Status = (typeof STATUSES)[number]
/** Cambios de estado permitidos. Cancelar o reembolsar devuelve la mercadería al inventario. */
const NEXT: Record<Status, Status[]> = {
  pending: ['paid', 'cancelled'],
  paid: ['shipped', 'delivered', 'refunded', 'cancelled'],
  shipped: ['delivered', 'refunded'],
  delivered: ['refunded'],
  cancelled: [],
  refunded: [],
}
const NUMBER_TAKEN = 'El número de pedido ya se usó; intente de nuevo'
const RESTOCK: Status[] = ['cancelled', 'refunded']
/** Pedidos que cuentan como venta. */
export const SOLD: Status[] = ['paid', 'shipped', 'delivered']

type Row = Order & { Customer?: Customer }
const orderView = (actor: TenantActor, o: Row) => ({
  id: o.id,
  orderNumber: o.orderNumber,
  customerId: o.customerId,
  customer: actor.seesPersonal ? (o.Customer?.fullName ?? null) : maskName(o.Customer?.fullName),
  status: o.status,
  subtotal: decimal(o.subtotal),
  tax: decimal(o.tax),
  total: decimal(o.total),
  currency: o.currency,
  paymentMethod: o.paymentMethod ?? null,
  paidAt: o.paidAt ?? null,
  createdAt: o.createdAt,
})

/** GET /api/commerce/orders?q=&status=&from=&to=&format=csv */
export async function listOrders(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const p = validatedQuery<typeof orderListSchema>(res)
  const where = { tenantId: actor.tenantId, ...(p.status ? { status: p.status } : {}), ...rangeWhere('createdAt', p.from, p.to), ...searchWhere(p.q, ['orderNumber']) }
  const { rows, count } = await Order.findAndCountAll({
    where, include: [{ model: Customer, attributes: ['id', 'fullName'] }], order: [['createdAt', 'DESC']], limit: p.limit, offset: p.offset,
  })
  const items = (rows as Row[]).map((o) => orderView(actor, o))
  if (p.csv) {
    return sendCsv(req, res, 'pedidos', [
      { label: 'Número', value: (o) => o.orderNumber },
      { label: 'Cliente', value: (o) => o.customer },
      { label: 'Estado', value: (o) => csvLabel(o.status) },
      { label: 'Subtotal', value: (o) => o.subtotal },
      { label: 'IVA', value: (o) => o.tax },
      { label: 'Total', value: (o) => o.total },
      { label: 'Pago', value: (o) => csvLabel(o.paymentMethod) },
      { label: 'Fecha', value: (o) => o.createdAt },
    ], items)
  }
  res.json(paged(items, count, p.page, p.limit))
}

/** GET /api/commerce/orders/:id — pedido con sus líneas. */
export async function getOrder(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const order = await findOwned(Order, actor.tenantId, req.params.id, 'Pedido', { include: [{ model: Customer, attributes: ['id', 'fullName'] }] })
  const items = await OrderItem.findAll({ where: { tenantId: actor.tenantId, orderId: order.id }, include: [{ model: Product, attributes: ['name', 'sku'] }] })
  res.json({
    order: orderView(actor, order as Row),
    items: items.map((i) => {
      const product = (i as OrderItem & { Product?: Product }).Product
      return { productId: i.productId, name: product?.name ?? null, sku: product?.sku ?? null, quantity: i.quantity, unitPrice: decimal(i.unitPrice), lineTotal: i.lineTotal }
    }),
  })
}

/**
 * POST /api/commerce/orders { customerId | customer, items: [{ productId, quantity }], taxRate?, paymentMethod? }
 * Los precios y el total los calcula el servidor con el catálogo; el stock baja en la misma transacción.
 */
export async function createOrder(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const { items: lines, taxRate, paymentMethod, customer: customerInput } = validated<typeof newOrderSchema>(res)

  const attempt = () =>
    auditedWrite(req, async (transaction) => {
      const customer = await resolveCustomer(actor, customerInput, transaction)
      const products = await orderProducts(actor.tenantId, lines, transaction)
      const cents = products.reduce((sum, p) => sum + Math.round(Number(p.price) * 100) * lines.get(String(p.id))!, 0)
      const taxCents = Math.round((cents * taxRate) / 100)
      const order = await Order.create(
        {
          tenantId: actor.tenantId, assignedTo: actor.userId, customerId: customer.id, orderNumber: await nextOrderNumber(actor.tenantId, transaction),
          subtotal: (cents / 100).toFixed(2), tax: (taxCents / 100).toFixed(2), total: ((cents + taxCents) / 100).toFixed(2),
          currency: products[0]?.currency ?? 'CRC', paymentMethod,
        },
        { transaction },
      )
      const items = await OrderItem.bulkCreate(
        products.map((p) => ({ tenantId: actor.tenantId, orderId: order.id, productId: p.id, quantity: lines.get(String(p.id))!, unitPrice: p.price })),
        { transaction },
      )
      await moveOrderStock(actor, order, items, -1, transaction)
      return { result: order, entry: entry(actor, 'commerce.order.create', 'order', order.id, { orderNumber: order.orderNumber, total: order.total }) }
    }, NUMBER_TAKEN)

  let order: Order | null = null
  // Dos pedidos simultáneos pueden calcular el mismo consecutivo: el índice único lo impide y se reintenta.
  for (let tries = 0; !order; tries++) {
    try {
      order = await attempt()
    } catch (error) {
      if (!(error instanceof HttpError && error.message === NUMBER_TAKEN && tries < 2)) throw error
    }
  }
  const full = await Order.findOne({ where: { id: order.id, tenantId: actor.tenantId }, include: [{ model: Customer, attributes: ['id', 'fullName'] }] })
  res.status(201).json({ order: orderView(actor, full as Row) })
  // Aviso al negocio y confirmación al cliente, con el formato de correo de BVA; nunca frena el pedido.
  void sendOrderMails(actor.tenantId, order.id, actor.userId)
}

/** PATCH /api/commerce/orders/:id { status, paymentMethod? } — avanzar, cancelar o reembolsar. */
export async function updateOrderStatus(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const { status, paymentMethod } = validated<typeof orderStatusSchema>(res)
  if (RESTOCK.includes(status) && !actor.canManage) throw new HttpError(403, 'Solo el dueño o un administrador puede cancelar o reembolsar')
  const updated = await auditedWrite(req, async (transaction) => {
    const order = await findOwned(Order, actor.tenantId, req.params.id, 'Pedido', { transaction, lock: transaction.LOCK.UPDATE })
    const from = order.status as Status
    if (!NEXT[from].includes(status)) throw new HttpError(409, 'Ese cambio de estado no está permitido')
    const changes: Partial<Pick<Order, 'status' | 'paymentMethod' | 'paidAt'>> = { status }
    if (paymentMethod) changes.paymentMethod = paymentMethod
    if (status === 'paid') {
      assertPaymentMethod(order, paymentMethod)
      changes.paidAt = new Date()
    }
    if (RESTOCK.includes(status)) {
      const items = await OrderItem.findAll({ where: { tenantId: actor.tenantId, orderId: order.id }, transaction })
      await moveOrderStock(actor, order, items, 1, transaction)
    }
    await order.update(changes, { transaction })
    return { result: order, entry: entry(actor, 'commerce.order.status', 'order', order.id, { from, to: status }) }
  })
  const full = await Order.findOne({ where: { id: updated.id, tenantId: actor.tenantId }, include: [{ model: Customer, attributes: ['id', 'fullName'] }] })
  res.json({ order: orderView(actor, full as Row) })
}
