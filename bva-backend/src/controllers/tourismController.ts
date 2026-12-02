import type { Request, Response } from 'express'
import { Op, type Transaction } from 'sequelize'
import { Customer } from '../models/crm.js'
import { Booking, Property } from '../models/tourism.js'
import { Tenant } from '../models/Tenant.js'
import { findOwned, resolveCustomer } from '../services/ownedRecords.js'
import { csvLabel, sendCsv } from '../utils/csv.js'
import { HttpError } from '../utils/httpError.js'
import {
  decimal, addDays, auditedWrite, dayValue, entry, listParams, maskName, moneyValue, nightsBetween, paged, personal, refId, tenantActor, todayIn,
  type TenantActor,
} from '../utils/tenantData.js'
import { bodyOf, boolean, integer, oneOf, optionalText, pick, queryText, text } from '../utils/validate.js'

const STATUSES = ['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled'] as const
const CHANNELS = ['direct', 'web', 'whatsapp', 'booking', 'airbnb', 'other'] as const
const TYPES = ['room', 'cabin', 'villa', 'apartment', 'tour', 'other'] as const
const MAX_NIGHTS = 90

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

/** Traslape de fechas: una reserva ocupa de la llegada (incluida) a la salida (excluida). */
const overlapping = (from: string, to: string) => ({ checkIn: { [Op.lt]: to }, checkOut: { [Op.gt]: from }, status: { [Op.ne]: 'cancelled' } })

/** Bloquea la propiedad y verifica que nadie más la tenga reservada en esas fechas. */
async function assertPropertyFree(tenantId: string, propertyId: string | number, from: string, to: string, excludeId: string | number | null, transaction: Transaction) {
  await Property.findOne({ where: { id: propertyId, tenantId }, lock: transaction.LOCK.UPDATE, transaction })
  const clash = await Booking.findOne({
    where: { tenantId, propertyId, ...overlapping(from, to), ...(excludeId ? { id: { [Op.ne]: excludeId } } : {}) },
    // Lectura con bloqueo: en MySQL ve también lo que otra transacción acaba de confirmar.
    lock: transaction.LOCK.UPDATE,
    transaction,
  })
  if (clash) throw new HttpError(409, 'La propiedad ya está reservada en esas fechas')
}

function stayDates(checkInRaw: unknown, checkOutRaw: unknown) {
  const checkIn = dayValue(checkInRaw, 'Llegada')
  const checkOut = dayValue(checkOutRaw, 'Salida')
  const nights = nightsBetween(checkIn, checkOut)
  if (nights < 1) throw new HttpError(400, 'La salida debe ser posterior a la llegada')
  if (nights > MAX_NIGHTS) throw new HttpError(400, `Máximo ${MAX_NIGHTS} noches por reserva`)
  return { checkIn, checkOut, nights }
}

function parseProperty(raw: Record<string, unknown>, creating: boolean) {
  const body = pick(raw, ['name', 'type', 'capacity', 'basePrice', 'address', 'isActive'] as const)
  const data: Partial<Pick<Property, 'name' | 'type' | 'capacity' | 'basePrice' | 'address' | 'isActive'>> = {}
  if (creating || body.name !== undefined) data.name = text(body.name, 'Nombre', 150)
  if (body.type !== undefined) data.type = oneOf(body.type, TYPES, 'Tipo')
  if (creating || body.capacity !== undefined) data.capacity = integer(body.capacity, 'Capacidad', 1, 500)
  if (creating || body.basePrice !== undefined) data.basePrice = moneyValue(body.basePrice, 'Precio por noche')
  if (body.address !== undefined) data.address = optionalText(body.address, 'Dirección', 255) ?? null
  if (body.isActive !== undefined) data.isActive = boolean(body.isActive, 'Activa')
  return data
}

/** GET /api/tourism/properties */
export async function listProperties(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const rows = await Property.findAll({ where: { tenantId: actor.tenantId }, order: [['name', 'ASC']], limit: 200 })
  res.json({ items: rows.map(propertyView) })
}

/** POST /api/tourism/properties — solo owner o admin. */
export async function createProperty(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const data = parseProperty(bodyOf(req), true)
  const row = await auditedWrite(req, async (transaction) => {
    const created = await Property.create({ ...data, name: data.name!, capacity: data.capacity!, basePrice: data.basePrice!, tenantId: actor.tenantId }, { transaction })
    return { result: created, entry: entry(actor, 'tourism.property.create', 'property', created.id) }
  })
  res.status(201).json({ property: propertyView(row) })
}

/** PATCH /api/tourism/properties/:id */
export async function updateProperty(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const data = parseProperty(bodyOf(req), false)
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
  const p = listParams(req, STATUSES)
  const from = p.from ? p.from.toISOString().slice(0, 10) : undefined
  const to = p.to ? p.to.toISOString().slice(0, 10) : undefined
  const propertyId = queryText(req.query.propertyId, 20)
  const where = {
    tenantId: actor.tenantId,
    ...(p.status ? { status: p.status } : {}),
    ...(propertyId ? { propertyId: refId(propertyId, 'Propiedad') } : {}),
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
  const body = bodyOf(req)
  const { checkIn, checkOut, nights } = stayDates(body.checkIn, body.checkOut)
  const guests = body.guests === undefined ? 1 : integer(body.guests, 'Huéspedes', 1, 500)
  const channel = body.channel === undefined ? 'direct' : oneOf(body.channel, CHANNELS, 'Canal')
  const notes = optionalText(body.notes, 'Notas', 1000) ?? null
  const created = await auditedWrite(req, async (transaction) => {
    const property = await findOwned(Property, actor.tenantId, body.propertyId, 'Propiedad', { transaction })
    if (!property.isActive) throw new HttpError(400, 'Esa propiedad no está activa')
    if (guests > property.capacity) throw new HttpError(400, `Capacidad máxima: ${property.capacity} personas`)
    const customer = await resolveCustomer(actor, body, transaction)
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
  const body = bodyOf(req)
  const status = body.status === undefined ? undefined : oneOf(body.status, STATUSES, 'Estado')
  if (status === 'cancelled' && !actor.canManage) throw new HttpError(403, 'Solo el dueño o un administrador puede cancelar reservas')
  const updated = await auditedWrite(req, async (transaction) => {
    const row = await findOwned(Booking, actor.tenantId, req.params.id, 'Reserva', { transaction, lock: transaction.LOCK.UPDATE })
    if (row.status === 'cancelled' || row.status === 'checked_out') throw new HttpError(409, 'La reserva ya está cerrada')
    const property = await findOwned(Property, actor.tenantId, row.propertyId, 'Propiedad', { transaction })
    const changes: Partial<Pick<Booking, 'checkIn' | 'checkOut' | 'status' | 'guests' | 'notes' | 'totalAmount'>> = {}
    if (body.checkIn !== undefined || body.checkOut !== undefined) {
      const stay = stayDates(body.checkIn ?? row.checkIn, body.checkOut ?? row.checkOut)
      await assertPropertyFree(actor.tenantId, row.propertyId, stay.checkIn, stay.checkOut, row.id, transaction)
      Object.assign(changes, { checkIn: stay.checkIn, checkOut: stay.checkOut, totalAmount: (stay.nights * Number(property.basePrice)).toFixed(2) })
    }
    if (body.guests !== undefined) {
      changes.guests = integer(body.guests, 'Huéspedes', 1, 500)
      if (changes.guests > property.capacity) throw new HttpError(400, `Capacidad máxima: ${property.capacity} personas`)
    }
    if (status) changes.status = status
    if (body.notes !== undefined) changes.notes = optionalText(body.notes, 'Notas', 1000) ?? null
    await row.update(changes, { transaction })
    return { result: row, entry: entry(actor, 'tourism.booking.update', 'booking', row.id, { fields: Object.keys(changes), status: row.status }) }
  })
  const full = await Booking.findOne({ where: { id: updated.id, tenantId: actor.tenantId }, include: INCLUDE })
  res.json({ booking: bookingView(actor, full as Row) })
}

/** GET /api/tourism/availability?from=AAAA-MM-DD&to=AAAA-MM-DD — propiedades libres en esas fechas. */
export async function availability(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const { checkIn, checkOut } = stayDates(req.query.from, req.query.to)
  const properties = await Property.findAll({ where: { tenantId: actor.tenantId, isActive: true }, order: [['name', 'ASC']], limit: 200 })
  const busy = await Booking.findAll({ where: { tenantId: actor.tenantId, ...overlapping(checkIn, checkOut) }, attributes: ['propertyId'] })
  const taken = new Set(busy.map((b) => String(b.propertyId)))
  res.json({ from: checkIn, to: checkOut, items: properties.map((p) => ({ ...propertyView(p), available: !taken.has(String(p.id)) })) })
}

/** Noches ocupadas y disponibles en un rango, para la ocupación. */
export async function occupancyFor(tenantId: string, from: string, to: string) {
  const [properties, bookings] = await Promise.all([
    Property.count({ where: { tenantId, isActive: true } }),
    Booking.findAll({ where: { tenantId, ...overlapping(from, to) }, attributes: ['checkIn', 'checkOut'], limit: 10_000 }),
  ])
  const nights = nightsBetween(from, to)
  const booked = bookings.reduce((sum, b) => sum + nightsBetween(b.checkIn < from ? from : b.checkIn, b.checkOut > to ? to : b.checkOut), 0)
  const capacity = properties * nights
  return { from, to, properties, bookedNights: booked, availableNights: capacity, rate: capacity ? Math.round((booked / capacity) * 1000) / 10 : 0 }
}

/** GET /api/tourism/occupancy?from=&to= — por defecto, los próximos 30 días. */
export async function occupancy(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const tenant = await Tenant.findByPk(actor.tenantId, { attributes: ['timezone'] })
  const today = todayIn(tenant?.timezone ?? 'America/Costa_Rica')
  const { checkIn, checkOut } = stayDates(req.query.from ?? today, req.query.to ?? addDays(today, 30))
  res.json(await occupancyFor(actor.tenantId, checkIn, checkOut))
}
