import type { Request, Response } from 'express'
import { Op, type Model } from 'sequelize'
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
  Service,
  Staff,
} from '../models/index.js'
import { LOW_STOCK, tenantOf } from './clientPanelController.js'

/** Cada listado entrega como máximo esta cantidad de filas recientes (el panel las pagina). */
const LIMIT = 100

const money = (value: unknown) => Math.round(Number(value ?? 0))

/** Lee un campo de una relación incluida (p. ej. el nombre del cliente de una cita). */
const related = (row: Model, as: string, field: string): string | null =>
  ((row.get(as) as Model | null)?.get(field) as string | undefined) ?? null

/** GET /api/tenant/crm — clientes y oportunidades de venta. */
export async function crm(req: Request, res: Response): Promise<void> {
  const tenantId = tenantOf(req)
  const [customers, leads] = await Promise.all([
    Customer.findAll({ where: { tenantId, isActive: true }, order: [['createdAt', 'DESC']], limit: LIMIT }),
    Lead.findAll({ where: { tenantId }, order: [['createdAt', 'DESC']], limit: LIMIT }),
  ])
  res.json({
    customers: customers.map((c) => ({
      id: c.id,
      fullName: c.fullName,
      email: c.email,
      phone: c.phone,
      source: c.source,
      createdAt: c.createdAt,
    })),
    leads: leads.map((l) => ({
      id: l.id,
      fullName: l.fullName,
      source: l.source,
      status: l.status,
      estimatedValue: l.estimatedValue === null ? null : money(l.estimatedValue),
      createdAt: l.createdAt,
    })),
  })
}

/** GET /api/tenant/appointments — agenda con servicio, profesional y cliente. */
export async function appointments(req: Request, res: Response): Promise<void> {
  const tenantId = tenantOf(req)
  const rows = await Appointment.findAll({
    where: { tenantId },
    include: [
      { model: Customer, attributes: ['fullName'] },
      { model: Service, attributes: ['name'] },
      { model: Staff, attributes: ['fullName'] },
    ],
    order: [['startsAt', 'DESC']],
    limit: LIMIT,
  })
  res.json({
    appointments: rows.map((a) => ({
      id: a.id,
      startsAt: a.startsAt,
      customer: related(a, 'Customer', 'fullName'),
      service: related(a, 'Service', 'name'),
      staff: related(a, 'Staff', 'fullName'),
      status: a.status,
      price: money(a.price),
    })),
  })
}

/** GET /api/tenant/tourism — propiedades y reservas. */
export async function tourism(req: Request, res: Response): Promise<void> {
  const tenantId = tenantOf(req)
  const [properties, bookings] = await Promise.all([
    Property.findAll({ where: { tenantId, isActive: true }, order: [['name', 'ASC']], limit: LIMIT }),
    Booking.findAll({
      where: { tenantId },
      include: [
        { model: Property, attributes: ['name'] },
        { model: Customer, attributes: ['fullName'] },
      ],
      order: [['checkIn', 'DESC']],
      limit: LIMIT,
    }),
  ])
  res.json({
    properties: properties.map((p) => ({
      id: p.id,
      name: p.name,
      type: p.type,
      capacity: p.capacity,
      basePrice: money(p.basePrice),
    })),
    bookings: bookings.map((b) => ({
      id: b.id,
      property: related(b, 'Property', 'name'),
      customer: related(b, 'Customer', 'fullName'),
      checkIn: b.checkIn,
      checkOut: b.checkOut,
      guests: b.guests,
      channel: b.channel,
      status: b.status,
      totalAmount: money(b.totalAmount),
    })),
  })
}

/** GET /api/tenant/commerce — productos (con aviso de existencias bajas) y pedidos. */
export async function commerce(req: Request, res: Response): Promise<void> {
  const tenantId = tenantOf(req)
  const [products, orders] = await Promise.all([
    Product.findAll({ where: { tenantId, isActive: true }, order: [['name', 'ASC']], limit: LIMIT }),
    Order.findAll({
      where: { tenantId },
      include: [{ model: Customer, attributes: ['fullName'] }],
      order: [['createdAt', 'DESC']],
      limit: LIMIT,
    }),
  ])
  res.json({
    products: products.map((p) => ({
      id: p.id,
      sku: p.sku,
      name: p.name,
      price: money(p.price),
      stock: p.stock,
      lowStock: p.stock <= LOW_STOCK,
    })),
    orders: orders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      customer: related(o, 'Customer', 'fullName'),
      status: o.status,
      paymentMethod: o.paymentMethod,
      total: money(o.total),
      createdAt: o.createdAt,
    })),
  })
}

/** GET /api/tenant/campaigns — promociones de BVA para todos y las propias de la empresa. */
export async function campaigns(req: Request, res: Response): Promise<void> {
  const tenantId = tenantOf(req)
  const rows = await Campaign.findAll({
    where: { status: { [Op.ne]: 'draft' }, [Op.or]: [{ tenantId: null }, { tenantId }] },
    order: [['startsAt', 'DESC']],
    limit: LIMIT,
  })
  const now = new Date()
  res.json({
    campaigns: rows.map((c) => ({
      id: c.id,
      title: c.title,
      kind: c.kind,
      discountPercent: c.discountPercent,
      startsAt: c.startsAt,
      endsAt: c.endsAt,
      // Lo que el cliente necesita saber: si hoy se ve en su página.
      status: c.status === 'paused' ? 'paused' : c.endsAt < now ? 'ended' : c.startsAt > now ? 'scheduled' : 'live',
    })),
  })
}

/** GET /api/tenant/ai-agents — agentes de la empresa. Nunca entrega instrucciones ni credenciales. */
export async function aiAgents(req: Request, res: Response): Promise<void> {
  const tenantId = tenantOf(req)
  const rows = await AiAgent.findAll({
    where: { tenantId, status: { [Op.ne]: 'draft' } },
    attributes: ['id', 'name', 'description', 'provider', 'model', 'status'],
    order: [['name', 'ASC']],
    limit: LIMIT,
  })
  res.json({
    agents: rows.map((a) => ({
      id: a.id,
      name: a.name,
      description: a.description,
      provider: a.provider,
      model: a.model,
      status: a.status,
    })),
  })
}
