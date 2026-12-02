import type { Request, Response } from 'express'
import { Customer, Lead } from '../models/crm.js'
import { Appointment, Service } from '../models/serviceModule.js'
import { Booking, Property } from '../models/tourism.js'
import { Order } from '../models/commerce.js'
import { Receivable } from '../models/receivables.js'
import { TenantModule } from '../models/platform.js'
import { Op } from 'sequelize'
import { customerScope, scopedCustomer, leadScope } from './crmScope.js'
import { csvLabel, sendCsv } from '../utils/csv.js'
import { HttpError } from '../utils/httpError.js'
import {
  decimal, auditedWrite, entry, listParams, maskName, optionalEmail, paged, personal, phoneValue, rangeWhere, searchWhere, tenantActor,
  type TenantActor,
} from '../utils/tenantData.js'
import { bodyOf, boolean, oneOf, optionalText, pick, text } from '../utils/validate.js'

const SOURCES = ['web', 'whatsapp', 'referral', 'walk_in', 'other'] as const
const STATES = ['active', 'inactive'] as const
const FIELDS = ['fullName', 'email', 'phone', 'source', 'notes', 'isActive'] as const

export const customerView = (actor: TenantActor, c: Customer) => ({
  id: c.id,
  fullName: actor.seesPersonal ? c.fullName : maskName(c.fullName),
  email: personal(actor, c.email ?? null),
  phone: personal(actor, c.phone ?? null),
  source: c.source,
  notes: personal(actor, c.notes ?? null),
  isActive: c.isActive,
  createdAt: c.createdAt,
})

/** Valida solo los campos permitidos: lo demás que mande el cliente (tenantId, id...) se ignora. */
function parseCustomer(raw: Record<string, unknown>, creating: boolean, actor: TenantActor) {
  const body = pick(raw, FIELDS)
  const data: Partial<Pick<Customer, 'fullName' | 'email' | 'phone' | 'source' | 'notes' | 'isActive'>> = {}
  if (creating || body.fullName !== undefined) data.fullName = text(body.fullName, 'Nombre', 150)
  if (body.email !== undefined) data.email = optionalEmail(body.email) ?? null
  if (body.phone !== undefined) data.phone = phoneValue(body.phone) ?? null
  if (body.source !== undefined) data.source = oneOf(body.source, SOURCES, 'Origen')
  if (body.notes !== undefined) data.notes = optionalText(body.notes, 'Notas', 2000) ?? null
  if (body.isActive !== undefined) {
    if (!actor.canManage) throw new HttpError(403, 'Solo el dueño o un administrador puede desactivar clientes')
    data.isActive = boolean(body.isActive, 'Activo')
  }
  return data
}

/** GET /api/crm/customers?q=&status=active|inactive&from=&to=&page=&format=csv */
export async function listCustomers(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const p = listParams(req, STATES)
  const where = {
    [Op.and]: [await customerScope(actor)],
    ...(p.status ? { isActive: p.status === 'active' } : {}),
    ...rangeWhere('createdAt', p.from, p.to),
    ...(actor.seesPersonal ? searchWhere(p.q, ['fullName', 'email', 'phone']) : searchWhere(p.q, ['fullName'])),
  }
  const { rows, count } = await Customer.findAndCountAll({ where, order: [['createdAt', 'DESC']], limit: p.limit, offset: p.offset })
  const items = rows.map((c) => customerView(actor, c))
  if (p.csv) {
    return sendCsv(req, res, 'clientes', [
      { label: 'Nombre', value: (c) => c.fullName },
      { label: 'Correo', value: (c) => c.email },
      { label: 'Teléfono', value: (c) => c.phone },
      { label: 'Origen', value: (c) => csvLabel(c.source) },
      { label: 'Activo', value: (c) => (c.isActive ? 'sí' : 'no') },
      { label: 'Alta', value: (c) => c.createdAt },
    ], items)
  }
  res.json(paged(items, count, p.page, p.limit))
}

/** GET /api/crm/customers/:id — ficha con su historial en los módulos activos de la empresa. */
export async function getCustomer(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const customer = await scopedCustomer(actor, req.params.id)
  const modules = await TenantModule.enabledKeys(actor.tenantId)
  const mine = { tenantId: actor.tenantId, customerId: customer.id }
  const recent = { where: { ...mine, ...(actor.role === 'agent' ? { assignedTo: actor.userId } : {}) }, limit: 10 }
  const [leads, appointments, bookings, orders, receivables] = await Promise.all([
    Lead.findAll({ ...recent, where: { ...mine, ...leadScope(actor) }, order: [['createdAt', 'DESC']] }),
    modules.includes('appointments')
      ? Appointment.findAll({ ...recent, order: [['startsAt', 'DESC']], include: [{ model: Service, attributes: ['name'] }] })
      : [],
    modules.includes('tourism')
      ? Booking.findAll({ ...recent, order: [['checkIn', 'DESC']], include: [{ model: Property, attributes: ['name'] }] })
      : [],
    modules.includes('commerce') ? Order.findAll({ ...recent, order: [['createdAt', 'DESC']] }) : [],
    modules.includes('commerce') ? Receivable.findAll({ ...recent, where: mine, order: [['dueDate', 'DESC']] }) : [],
  ])
  const nameOf = (row: unknown, key: 'Service' | 'Property') => (row as Record<string, { name?: string } | undefined>)[key]?.name ?? null
  res.json({
    customer: customerView(actor, customer),
    history: {
      leads: leads.map((l) => ({ id: l.id, status: l.status, estimatedValue: l.estimatedValue == null ? null : decimal(l.estimatedValue), createdAt: l.createdAt })),
      appointments: appointments.map((a) => ({ id: a.id, service: nameOf(a, 'Service'), startsAt: a.startsAt, status: a.status, price: decimal(a.price) })),
      bookings: bookings.map((b) => ({ id: b.id, property: nameOf(b, 'Property'), checkIn: b.checkIn, checkOut: b.checkOut, status: b.status })),
      orders: orders.map((o) => ({ id: o.id, orderNumber: o.orderNumber, total: decimal(o.total), status: o.status, createdAt: o.createdAt })),
      receivables: receivables.map((r) => ({ id: r.id, number: r.number, amount: decimal(r.amount), paidAmount: decimal(r.paidAmount), dueDate: r.dueDate, status: r.status })),
    },
  })
}

/** POST /api/crm/customers */
export async function createCustomer(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const data = parseCustomer(bodyOf(req), true, actor)
  const created = await auditedWrite(req, async (transaction) => {
    const row = await Customer.create({ ...data, fullName: data.fullName!, tenantId: actor.tenantId, createdBy: actor.userId }, { transaction })
    return { result: row, entry: entry(actor, 'crm.customer.create', 'customer', row.id) }
  })
  res.status(201).json({ customer: customerView(actor, created) })
}

/** PATCH /api/crm/customers/:id */
export async function updateCustomer(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const data = parseCustomer(bodyOf(req), false, actor)
  const updated = await auditedWrite(req, async (transaction) => {
    const row = await scopedCustomer(actor, req.params.id, { transaction, lock: transaction.LOCK.UPDATE })
    await row.update(data, { transaction })
    return { result: row, entry: entry(actor, 'crm.customer.update', 'customer', row.id, { fields: Object.keys(data) }) }
  })
  res.json({ customer: customerView(actor, updated) })
}

/** DELETE /api/crm/customers/:id — no se borra lo que tiene historia: se desactiva. */
export async function deactivateCustomer(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const updated = await auditedWrite(req, async (transaction) => {
    const row = await scopedCustomer(actor, req.params.id, { transaction })
    await row.update({ isActive: false }, { transaction })
    return { result: row, entry: entry(actor, 'crm.customer.deactivate', 'customer', row.id) }
  })
  res.json({ customer: customerView(actor, updated) })
}

/** GET /api/customers/lookup?q= — selector de clientes para citas, reservas, pedidos y cobros. */
export async function lookupCustomers(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const { q } = listParams(req)
  const rows = await Customer.findAll({
    where: { [Op.and]: [await customerScope(actor)], isActive: true, ...searchWhere(q, ['fullName', 'email', 'phone']) },
    order: [['fullName', 'ASC']],
    limit: 20,
    attributes: ['id', 'fullName', 'email'],
  })
  res.json({ items: rows.map((c) => ({ id: c.id, fullName: c.fullName, email: c.email })) })
}
