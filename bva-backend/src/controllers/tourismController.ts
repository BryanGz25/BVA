import type { Request, Response } from 'express'
import { Op } from 'sequelize'
import { Customer } from '../models/crm.js'
import { Booking, Property } from '../models/tourism.js'
import { findOwned, resolveCustomer } from '../services/ownedRecords.js'
import { assertCapacity, assertPropertyFree, bookableProperty, occupancyFor, occupancyRange, overlapping, rescheduledStay } from '../services/tourism.js'
import { csvLabel, sendCsv } from '../utils/csv.js'
import { HttpError } from '../utils/httpError.js'
import { decimal, auditedWrite, entry, maskName, nightsBetween, paged, personal, tenantActor, type TenantActor } from '../utils/tenantData.js'
import { defined, validated, validatedQuery } from '../middlewares/validateRequest.js'
import type {
  availabilitySchema, bookingChangesSchema, bookingListSchema, newBookingSchema, newPropertySchema, occupancySchema, propertyChangesSchema,
} from '../validators/tourism.js'

const propertyView = (p: Property) => ({
  id: p.id, name: p.name, type: p.type, capacity: p.capacity, basePrice: decimal(p.basePrice), currency: p.currency, address: p.address ?? null, isActive: p.isActive,
})

type Row = Booking & { Customer?: Customer; Property?: Property }
const bookingView = (actor: TenantActor, b: Row) => ({
  id: b.id,
  propertyId: b.propertyId,
  property: b.Property?.name ?? null,
  customerId: b.customerId,
  customer: actor.seesPersonal ? (b.Customer?.fullName ?? null) : maskName(b.Customer?.fullName),
  checkIn: b.checkIn,
  checkOut: b.checkOut,
  nights: nightsBetween(b.checkIn, b.checkOut),
  guests: b.guests,
  status: b.status,
  channel: b.channel,
  totalAmount: decimal(b.totalAmount),
  currency: b.currency,
  notes: personal(actor, b.notes ?? null),
})
const INCLUDE = [
  { model: Customer, attributes: ['id', 'fullName'] },
  { model: Property, attributes: ['id', 'name'] },
]

/** GET /api/tourism/properties */
export async function listProperties(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const rows = await Property.findAll({ where: { tenantId: actor.tenantId }, order: [['name', 'ASC']], limit: 200 })
  res.json({ items: rows.map(propertyView) })
}

/** POST /api/tourism/properties — solo owner o admin. */
export async function createProperty(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const data = defined(validated<typeof newPropertySchema>(res))
  const row = await auditedWrite(req, async (transaction) => {
    const created = await Property.create({ ...data, name: data.name!, capacity: data.capacity!, basePrice: data.basePrice!, tenantId: actor.tenantId }, { transaction })
    return { result: created, entry: entry(actor, 'tourism.property.create', 'property', created.id) }
  })
  res.status(201).json({ property: propertyView(row) })
}

/** PATCH /api/tourism/properties/:id */
export async function updateProperty(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const data = defined(validated<typeof propertyChangesSchema>(res))
  const row = await auditedWrite(req, async (transaction) => {
    const property = await findOwned(Property, actor.tenantId, req.params.id, 'Propiedad', { transaction })
    await property.update(data, { transaction })
    return { result: property, entry: entry(actor, 'tourism.property.update', 'property', property.id, { fields: Object.keys(data) }) }
  })
  res.json({ property: propertyView(row) })
}

/** GET /api/tourism/bookings?from=&to=&status=&propertyId=&format=csv — reservas que tocan el rango de fechas. */
export async function listBookings(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const p = validatedQuery<typeof bookingListSchema>(res)
  const from = p.from ? p.from.toISOString().slice(0, 10) : undefined
  const to = p.to ? p.to.toISOString().slice(0, 10) : undefined
  const propertyId = p.propertyId
  const where = {
    tenantId: actor.tenantId,
    ...(p.status ? { status: p.status } : {}),
    ...(propertyId ? { propertyId } : {}),
    ...(from ? { checkOut: { [Op.gt]: from } } : {}),
    ...(to ? { checkIn: { [Op.lt]: to } } : {}),
  }
  const { rows, count } = await Booking.findAndCountAll({ where, include: INCLUDE, order: [['checkIn', 'ASC']], limit: p.limit, offset: p.offset })
  const items = (rows as Row[]).map((b) => bookingView(actor, b))
  if (p.csv) {
    return sendCsv(req, res, 'reservas', [
      { label: 'Propiedad', value: (b) => b.property },
      { label: 'Cliente', value: (b) => b.customer },
      { label: 'Llegada', value: (b) => b.checkIn },
      { label: 'Salida', value: (b) => b.checkOut },
      { label: 'Huéspedes', value: (b) => b.guests },
      { label: 'Estado', value: (b) => csvLabel(b.status) },
      { label: 'Canal', value: (b) => csvLabel(b.channel) },
      { label: 'Total', value: (b) => b.totalAmount },
    ], items)
  }
  res.json(paged(items, count, p.page, p.limit))
}

/** POST /api/tourism/bookings { propertyId, customerId | customer, checkIn, checkOut, guests?, channel?, notes? } */
export async function createBooking(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const { checkIn, checkOut, guests, channel, ...body } = validated<typeof newBookingSchema>(res)
  const nights = nightsBetween(checkIn, checkOut)
  const notes = body.notes ?? null
  const created = await auditedWrite(req, async (transaction) => {
    const property = await bookableProperty(actor.tenantId, body.propertyId, guests, transaction)
    const customer = await resolveCustomer(actor, body.customer, transaction)
    await assertPropertyFree(actor.tenantId, property.id, checkIn, checkOut, null, transaction)
    // El total lo calcula el servidor: noches por precio base.
    const totalAmount = (nights * Number(property.basePrice)).toFixed(2)
    const row = await Booking.create(
      { tenantId: actor.tenantId, assignedTo: actor.userId, propertyId: property.id, customerId: customer.id, checkIn, checkOut, guests, channel, totalAmount, currency: property.currency, notes },
      { transaction },
    )
    return { result: row, entry: entry(actor, 'tourism.booking.create', 'booking', row.id, { checkIn, checkOut, propertyId: property.id }) }
  })
  const full = await Booking.findOne({ where: { id: created.id, tenantId: actor.tenantId }, include: INCLUDE })
  res.status(201).json({ booking: bookingView(actor, full as Row) })
}

/** PATCH /api/tourism/bookings/:id { checkIn?, checkOut?, status?, guests?, notes? } */
export async function updateBooking(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const body = validated<typeof bookingChangesSchema>(res)
  const status = body.status
  if (status === 'cancelled' && !actor.canManage) throw new HttpError(403, 'Solo el dueño o un administrador puede cancelar reservas')
  const updated = await auditedWrite(req, async (transaction) => {
    const row = await findOwned(Booking, actor.tenantId, req.params.id, 'Reserva', { transaction, lock: transaction.LOCK.UPDATE })
    if (row.status === 'cancelled' || row.status === 'checked_out') throw new HttpError(409, 'La reserva ya está cerrada')
    const property = await findOwned(Property, actor.tenantId, row.propertyId, 'Propiedad', { transaction })
    const changes: Partial<Pick<Booking, 'checkIn' | 'checkOut' | 'status' | 'guests' | 'notes' | 'totalAmount'>> = {}
    if (body.checkIn !== undefined || body.checkOut !== undefined) {
      const stay = rescheduledStay(row, body.checkIn, body.checkOut)
      await assertPropertyFree(actor.tenantId, row.propertyId, stay.checkIn, stay.checkOut, row.id, transaction)
      Object.assign(changes, { checkIn: stay.checkIn, checkOut: stay.checkOut, totalAmount: (stay.nights * Number(property.basePrice)).toFixed(2) })
    }
    if (body.guests !== undefined) {
      assertCapacity(property, body.guests)
      changes.guests = body.guests
    }
    if (status) changes.status = status
    if (body.notes !== undefined) changes.notes = body.notes
    await row.update(changes, { transaction })
    return { result: row, entry: entry(actor, 'tourism.booking.update', 'booking', row.id, { fields: Object.keys(changes), status: row.status }) }
  })
  const full = await Booking.findOne({ where: { id: updated.id, tenantId: actor.tenantId }, include: INCLUDE })
  res.json({ booking: bookingView(actor, full as Row) })
}

/** GET /api/tourism/availability?from=AAAA-MM-DD&to=AAAA-MM-DD — propiedades libres en esas fechas. */
export async function availability(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const { from: checkIn, to: checkOut } = validatedQuery<typeof availabilitySchema>(res)
  const properties = await Property.findAll({ where: { tenantId: actor.tenantId, isActive: true }, order: [['name', 'ASC']], limit: 200 })
  const busy = await Booking.findAll({ where: { tenantId: actor.tenantId, ...overlapping(checkIn, checkOut) }, attributes: ['propertyId'] })
  const taken = new Set(busy.map((b) => String(b.propertyId)))
  res.json({ from: checkIn, to: checkOut, items: properties.map((p) => ({ ...propertyView(p), available: !taken.has(String(p.id)) })) })
}

/** GET /api/tourism/occupancy?from=&to= — por defecto, los próximos 30 días. */
export async function occupancy(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const query = validatedQuery<typeof occupancySchema>(res)
  const { from, to } = await occupancyRange(actor.tenantId, query.from, query.to)
  res.json(await occupancyFor(actor.tenantId, from, to))
}
