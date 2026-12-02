import type { Request, Response } from 'express'
import { Op } from 'sequelize'
import { InventoryLog, Product } from '../models/commerce.js'
import { findOwned } from '../services/ownedRecords.js'
import { sendCsv } from '../utils/csv.js'
import { HttpError } from '../utils/httpError.js'
import { decimal, auditedWrite, entry, listParams, moneyValue, paged, searchWhere, tenantActor } from '../utils/tenantData.js'
import { bodyOf, boolean, integer, oneOf, optionalText, pick, queryText, text } from '../utils/validate.js'

export const LOW_STOCK_DEFAULT = 5
const STATES = ['active', 'inactive', 'low'] as const
const MOVES = ['purchase', 'return', 'adjustment', 'damage'] as const

const productView = (p: Product) => ({
  id: p.id, sku: p.sku, name: p.name, description: p.description ?? null, price: decimal(p.price), currency: p.currency, stock: p.stock, isActive: p.isActive,
})

/** Umbral de stock bajo (?threshold=), entre 0 y 10 000. */
export const lowStockThreshold = (value: unknown): number => {
  const raw = queryText(value, 6)
  if (!raw) return LOW_STOCK_DEFAULT
  const n = Number(raw)
  if (!Number.isInteger(n) || n < 0 || n > 10_000) throw new HttpError(400, 'Umbral: debe ser un entero entre 0 y 10000')
  return n
}

function parseProduct(raw: Record<string, unknown>, creating: boolean) {
  // El stock NO se edita aquí: solo cambia con movimientos registrados (POST /stock) o pedidos.
  const body = pick(raw, ['sku', 'name', 'description', 'price', 'isActive'] as const)
  const data: Partial<Pick<Product, 'sku' | 'name' | 'description' | 'price' | 'isActive'>> = {}
  if (creating || body.sku !== undefined) {
    data.sku = text(body.sku, 'SKU', 64)
    if (!/^[A-Za-z0-9._-]+$/.test(data.sku)) throw new HttpError(400, 'SKU: solo letras, números, punto, guion y guion bajo')
  }
  if (creating || body.name !== undefined) data.name = text(body.name, 'Nombre', 150)
  if (body.description !== undefined) data.description = optionalText(body.description, 'Descripción', 2000) ?? null
  if (creating || body.price !== undefined) data.price = moneyValue(body.price, 'Precio')
  if (body.isActive !== undefined) data.isActive = boolean(body.isActive, 'Activo')
  return data
}

/** GET /api/commerce/products?q=&status=active|inactive|low&threshold=&format=csv — catálogo. */
export async function listProducts(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const p = listParams(req, STATES)
  const threshold = lowStockThreshold(req.query.threshold)
  const where = {
    tenantId: actor.tenantId,
    ...(p.status === 'active' ? { isActive: true } : p.status === 'inactive' ? { isActive: false } : {}),
    ...(p.status === 'low' ? { isActive: true, stock: { [Op.lte]: threshold } } : {}),
    ...searchWhere(p.q, ['name', 'sku']),
  }
  const { rows, count } = await Product.findAndCountAll({ where, order: [['name', 'ASC']], limit: p.limit, offset: p.offset })
  const items = rows.map(productView)
  if (p.csv) {
    return sendCsv(req, res, 'productos', [
      { label: 'SKU', value: (r) => r.sku },
      { label: 'Nombre', value: (r) => r.name },
      { label: 'Precio', value: (r) => r.price },
      { label: 'Existencia', value: (r) => r.stock },
      { label: 'Activo', value: (r) => (r.isActive ? 'sí' : 'no') },
    ], items)
  }
  res.json({ ...paged(items, count, p.page, p.limit), threshold })
}

/** GET /api/commerce/low-stock?threshold= — alertas: productos activos con poca existencia. */
export async function lowStock(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const threshold = lowStockThreshold(req.query.threshold)
  const rows = await Product.findAll({
    where: { tenantId: actor.tenantId, isActive: true, stock: { [Op.lte]: threshold } },
    order: [['stock', 'ASC'], ['name', 'ASC']],
    limit: 100,
  })
  res.json({ threshold, items: rows.map(productView) })
}

/** POST /api/commerce/products { sku, name, price, description?, stock? } — el stock inicial queda en el kardex. */
export async function createProduct(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const body = bodyOf(req)
  const data = parseProduct(body, true)
  const initial = body.stock === undefined ? 0 : integer(body.stock, 'Existencia inicial', 0, 1_000_000)
  const row = await auditedWrite(req, async (transaction) => {
    const product = await Product.create(
      { ...data, sku: data.sku!, name: data.name!, price: data.price!, stock: initial, tenantId: actor.tenantId },
      { transaction },
    )
    if (initial > 0) {
      await InventoryLog.create(
        { tenantId: actor.tenantId, productId: product.id, userId: actor.userId, changeQty: initial, stockAfter: initial, reason: 'purchase', note: 'Existencia inicial' },
        { transaction },
      )
    }
    return { result: product, entry: entry(actor, 'commerce.product.create', 'product', product.id, { stock: initial }) }
  }, 'Ya hay un producto con ese SKU')
  res.status(201).json({ product: productView(row) })
}

/** PATCH /api/commerce/products/:id */
export async function updateProduct(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const data = parseProduct(bodyOf(req), false)
  const row = await auditedWrite(req, async (transaction) => {
    const product = await findOwned(Product, actor.tenantId, req.params.id, 'Producto', { transaction })
    await product.update(data, { transaction })
    return { result: product, entry: entry(actor, 'commerce.product.update', 'product', product.id, { fields: Object.keys(data) }) }
  }, 'Ya hay un producto con ese SKU')
  res.json({ product: productView(row) })
}

/**
 * POST /api/commerce/products/:id/stock { changeQty, reason, note? } — entrada o salida manual.
 * Producto bloqueado en la transacción: la existencia nunca queda negativa ni se pierde un movimiento.
 */
export async function moveStock(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const body = bodyOf(req)
  const changeQty = integer(body.changeQty, 'Cantidad', -1_000_000, 1_000_000)
  if (changeQty === 0) throw new HttpError(400, 'Cantidad: el movimiento no puede ser cero')
  const reason = oneOf(body.reason, MOVES, 'Motivo')
  const note = optionalText(body.note, 'Nota', 255) ?? null
  const row = await auditedWrite(req, async (transaction) => {
    const product = await findOwned(Product, actor.tenantId, req.params.id, 'Producto', { transaction, lock: transaction.LOCK.UPDATE })
    const stockAfter = product.stock + changeQty
    if (stockAfter < 0) throw new HttpError(409, `No hay suficiente existencia (quedan ${product.stock})`)
    await product.update({ stock: stockAfter }, { transaction })
    await InventoryLog.create({ tenantId: actor.tenantId, productId: product.id, userId: actor.userId, changeQty, stockAfter, reason, note }, { transaction })
    return { result: product, entry: entry(actor, 'commerce.stock.move', 'product', product.id, { changeQty, reason, stockAfter }) }
  })
  res.json({ product: productView(row) })
}

/** GET /api/commerce/products/:id/movements — kardex del producto (últimos 100). */
export async function productMovements(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const product = await findOwned(Product, actor.tenantId, req.params.id, 'Producto')
  const rows = await InventoryLog.findAll({ where: { tenantId: actor.tenantId, productId: product.id }, order: [['id', 'DESC']], limit: 100 })
  res.json({
    product: productView(product),
    items: rows.map((l) => ({ id: l.id, changeQty: l.changeQty, stockAfter: l.stockAfter, reason: l.reason, note: l.note ?? null, orderId: l.orderId ?? null, createdAt: l.createdAt })),
  })
}
