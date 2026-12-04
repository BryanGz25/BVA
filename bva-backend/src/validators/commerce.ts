/** Esquemas de comercio: productos e inventario, pedidos y cuentas por cobrar. */
import { optional, partial, type FieldRule } from '../middlewares/validateRequest.js'
import { RECEIVABLE_STATUSES } from '../models/receivables.js'
import { HttpError } from '../utils/httpError.js'
import { dayValue, moneyValue, optionalRefId, refId } from '../utils/tenantData.js'
import { boolean, integer, oneOf, optionalText, queryText, text } from '../utils/validate.js'
import { customerInput, listSchema } from './common.js'

export const LOW_STOCK_DEFAULT = 5
export const PRODUCT_STATES = ['active', 'inactive', 'low'] as const
export const STOCK_MOVES = ['purchase', 'return', 'adjustment', 'damage'] as const
export const ORDER_STATUSES = ['pending', 'paid', 'shipped', 'delivered', 'cancelled', 'refunded'] as const
export const PAYMENT_METHODS = ['sinpe', 'card', 'cash', 'transfer', 'other'] as const
/** Tarifas de IVA de Costa Rica (%). */
export const TAX_RATES = [0, 1, 2, 4, 13]
export const RECEIVABLE_FILTERS = [...RECEIVABLE_STATUSES, 'overdue'] as const

const bad = (message: string) => new HttpError(400, message)
const paymentMethod = (value: unknown) => oneOf(value, PAYMENT_METHODS, 'Forma de pago')

/** Umbral de stock bajo (?threshold=), entre 0 y 10 000. */
const threshold: FieldRule<number> = (value) => {
  const raw = queryText(value, 6)
  if (!raw) return LOW_STOCK_DEFAULT
  const n = Number(raw)
  if (!Number.isInteger(n) || n < 0 || n > 10_000) throw bad('Umbral: debe ser un entero entre 0 y 10000')
  return n
}

/** POST /commerce/products { sku, name, price, description?, stock? } — el stock luego solo cambia con movimientos. */
const productFields = {
  sku: ((value) => {
    const sku = text(value, 'SKU', 64)
    if (!/^[A-Za-z0-9._-]+$/.test(sku)) throw bad('SKU: solo letras, números, punto, guion y guion bajo')
    return sku
  }) satisfies FieldRule<string>,
  name: ((value) => text(value, 'Nombre', 150)) satisfies FieldRule<string>,
  description: ((value) => optionalText(value, 'Descripción', 2000)) satisfies FieldRule<string | null | undefined>,
  price: ((value) => moneyValue(value, 'Precio')) satisfies FieldRule<string>,
  isActive: optional((value) => boolean(value, 'Activo')),
}
export const newProductSchema = {
  ...productFields,
  stock: ((value) => (value === undefined ? 0 : integer(value, 'Existencia inicial', 0, 1_000_000))) satisfies FieldRule<number>,
}
/** PATCH /commerce/products/:id — el stock no se edita aquí. */
export const productChangesSchema = partial(productFields)
export const productListSchema = { ...listSchema(PRODUCT_STATES), threshold }
export const lowStockSchema = { threshold }

/** POST /commerce/products/:id/stock { changeQty, reason, note? } */
export const stockMoveSchema = {
  changeQty: ((value) => {
    const qty = integer(value, 'Cantidad', -1_000_000, 1_000_000)
    if (qty === 0) throw bad('Cantidad: el movimiento no puede ser cero')
    return qty
  }) satisfies FieldRule<number>,
  reason: ((value) => oneOf(value, STOCK_MOVES, 'Motivo')) satisfies FieldRule<(typeof STOCK_MOVES)[number]>,
  note: ((value) => optionalText(value, 'Nota', 255) ?? null) satisfies FieldRule<string | null>,
}

/** Líneas pedidas: productos sin repetir (se suman), con cantidad entera positiva; máximo 50. */
const orderItems: FieldRule<Map<string, number>> = (raw) => {
  if (!Array.isArray(raw) || raw.length === 0) throw bad('Agregue al menos un producto')
  if (raw.length > 50) throw bad('Máximo 50 líneas por pedido')
  const lines = new Map<string, number>()
  for (const item of raw) {
    const line = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>
    const productId = refId(line.productId, 'Producto')
    lines.set(productId, (lines.get(productId) ?? 0) + integer(line.quantity, 'Cantidad', 1, 10_000))
  }
  return lines
}

/** POST /commerce/orders { customerId | customer, items: [{ productId, quantity }], taxRate?, paymentMethod? } */
export const newOrderSchema = {
  items: orderItems,
  taxRate: ((value) => {
    const rate = value === undefined ? 13 : Number(value)
    if (!TAX_RATES.includes(rate)) throw bad('IVA: use 0, 1, 2, 4 o 13 %')
    return rate
  }) satisfies FieldRule<number>,
  paymentMethod: ((value) => (value === undefined || value === null ? null : paymentMethod(value))) satisfies FieldRule<(typeof PAYMENT_METHODS)[number] | null>,
  customer: customerInput,
}
/** PATCH /commerce/orders/:id { status, paymentMethod? } */
export const orderStatusSchema = {
  status: ((value) => oneOf(value, ORDER_STATUSES, 'Estado')) satisfies FieldRule<(typeof ORDER_STATUSES)[number]>,
  paymentMethod: optional(paymentMethod),
}
export const orderListSchema = listSchema(ORDER_STATUSES)

/** POST /receivables { customerId | customer, number, issuedAt, dueDate, amount, orderId? } */
export const newReceivableSchema = {
  number: ((value) => text(value, 'Número de factura', 40)) satisfies FieldRule<string>,
  issuedAt: ((value) => dayValue(value, 'Emisión')) satisfies FieldRule<string>,
  dueDate: ((value) => dayValue(value, 'Vencimiento')) satisfies FieldRule<string>,
  amount: ((value) => moneyValue(value, 'Monto', { min: 0.01 })) satisfies FieldRule<string>,
  orderId: ((value) => optionalRefId(value, 'Pedido') ?? null) satisfies FieldRule<string | null>,
  customer: customerInput,
}
export const newReceivableOptions = {
  check: ({ issuedAt, dueDate }: { issuedAt: string; dueDate: string }) => {
    if (dueDate < issuedAt) throw bad('El vencimiento no puede ser antes de la emisión')
  },
}
/** POST /receivables/:id/payments { amount } */
export const receivablePaymentSchema = { amount: ((value) => moneyValue(value, 'Abono', { min: 0.01 })) satisfies FieldRule<string> }
export const receivableListSchema = listSchema(RECEIVABLE_FILTERS)
