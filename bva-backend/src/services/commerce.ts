/** Reglas de negocio de comercio que consultan la base: inventario, consecutivos, pedidos y abonos. */
import { Op, type Transaction } from 'sequelize'
import { InventoryLog, Order, OrderItem, Product } from '../models/commerce.js'
import type { Receivable } from '../models/receivables.js'
import { HttpError } from '../utils/httpError.js'
import type { TenantActor } from '../utils/tenantData.js'

/** Consecutivo visible por empresa y año: CV-2026-000123. */
export async function nextOrderNumber(tenantId: string, transaction: Transaction): Promise<string> {
  const prefix = `CV-${new Date().getUTCFullYear()}-`
  const count = await Order.count({ where: { tenantId, orderNumber: { [Op.like]: `${prefix}%` } }, transaction })
  return `${prefix}${String(count + 1).padStart(6, '0')}`
}

/** Productos activos de la empresa para las líneas de un pedido (todos deben existir). */
export async function orderProducts(tenantId: string, lines: Map<string, number>, transaction: Transaction): Promise<Product[]> {
  const ids = [...lines.keys()].sort()
  const products = await Product.findAll({ where: { tenantId, id: ids, isActive: true }, transaction })
  if (products.length !== ids.length) throw new HttpError(400, 'Algún producto no existe o no está activo')
  return products
}

/** Mueve el inventario de las líneas de un pedido (venta resta, devolución suma) y lo deja en el kardex. */
export async function moveOrderStock(actor: TenantActor, order: Order, items: OrderItem[], sign: 1 | -1, transaction: Transaction) {
  const ids = [...new Set(items.map((i) => String(i.productId)))].sort()
  const products = await Product.findAll({ where: { tenantId: actor.tenantId, id: ids }, order: [['id', 'ASC']], lock: transaction.LOCK.UPDATE, transaction })
  const byId = new Map(products.map((p) => [String(p.id), p]))
  for (const item of items) {
    const product = byId.get(String(item.productId))
    if (!product) throw new HttpError(400, 'Producto: no encontrado')
    const stockAfter = product.stock + sign * item.quantity
    if (stockAfter < 0) throw new HttpError(409, `No hay suficiente existencia de «${product.name}» (quedan ${product.stock})`)
    await product.update({ stock: stockAfter }, { transaction })
    await InventoryLog.create(
      { tenantId: actor.tenantId, productId: product.id, orderId: order.id, userId: actor.userId, changeQty: sign * item.quantity, stockAfter, reason: sign < 0 ? 'sale' : 'return' },
      { transaction },
    )
  }
}

/** Para marcar un pedido como pagado hace falta saber cómo se pagó. */
export function assertPaymentMethod(order: Order, paymentMethod: string | undefined) {
  if (!paymentMethod && !order.paymentMethod) throw new HttpError(400, 'Indique la forma de pago')
}

/** Monto como se lee en pantalla (₡40 000,00), para los mensajes que ve la persona. */
const formatAmount = (value: number, currency: string) => new Intl.NumberFormat('es-CR', { style: 'currency', currency }).format(value)

/** Abono a una cuenta por cobrar: no puede superar el saldo. Devuelve lo que cambia en la fila. */
export function receivablePayment(row: Receivable, payment: string) {
  const paidCents = Math.round(Number(row.paidAmount ?? 0) * 100) + Math.round(Number(payment) * 100)
  const totalCents = Math.round(Number(row.amount) * 100)
  if (paidCents > totalCents) throw new HttpError(400, `El abono supera el saldo (${formatAmount((totalCents - paidCents) / 100 + Number(payment), row.currency)})`)
  return { paidAmount: (paidCents / 100).toFixed(2), status: paidCents === totalCents ? ('paid' as const) : ('partial' as const) }
}
