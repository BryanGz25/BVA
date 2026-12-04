/** Reglas de negocio de turismo que consultan la base: disponibilidad, capacidad y ocupación. */
import { Op, type Transaction } from 'sequelize'
import { Booking, Property } from '../models/tourism.js'
import { Tenant } from '../models/Tenant.js'
import { HttpError } from '../utils/httpError.js'
import { addDays, nightsBetween, todayIn } from '../utils/tenantData.js'
import { checkStay } from '../validators/tourism.js'
import { findOwned } from './ownedRecords.js'

/** Traslape de fechas: una reserva ocupa de la llegada (incluida) a la salida (excluida). */
export const overlapping = (from: string, to: string) => ({ checkIn: { [Op.lt]: to }, checkOut: { [Op.gt]: from }, status: { [Op.ne]: 'cancelled' } })

/** Bloquea la propiedad y verifica que nadie más la tenga reservada en esas fechas. */
export async function assertPropertyFree(tenantId: string, propertyId: string | number, from: string, to: string, excludeId: string | number | null, transaction: Transaction) {
  await Property.findOne({ where: { id: propertyId, tenantId }, lock: transaction.LOCK.UPDATE, transaction })
  const clash = await Booking.findOne({
    where: { tenantId, propertyId, ...overlapping(from, to), ...(excludeId ? { id: { [Op.ne]: excludeId } } : {}) },
    // Lectura con bloqueo: en MySQL ve también lo que otra transacción acaba de confirmar.
    lock: transaction.LOCK.UPDATE,
    transaction,
  })
  if (clash) throw new HttpError(409, 'La propiedad ya está reservada en esas fechas')
}

/** La propiedad admite esa cantidad de huéspedes. */
export function assertCapacity(property: Property, guests: number) {
  if (guests > property.capacity) throw new HttpError(400, `Capacidad máxima: ${property.capacity} personas`)
}

/** Propiedad de la empresa que se puede reservar para esos huéspedes. */
export async function bookableProperty(tenantId: string, id: string, guests: number, transaction: Transaction): Promise<Property> {
  const property = await findOwned(Property, tenantId, id, 'Propiedad', { transaction })
  if (!property.isActive) throw new HttpError(400, 'Esa propiedad no está activa')
  assertCapacity(property, guests)
  return property
}

/** Al reprogramar puede venir solo una fecha: la estadía se arma con la que ya tenía la reserva. */
export function rescheduledStay(row: Booking, checkIn: string | undefined, checkOut: string | undefined) {
  const stay = { checkIn: checkIn ?? row.checkIn, checkOut: checkOut ?? row.checkOut }
  return { ...stay, nights: checkStay(stay.checkIn, stay.checkOut) }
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

/** Rango de la ocupación: sin fechas, de hoy (en la zona horaria de la empresa) a 30 días. */
export async function occupancyRange(tenantId: string, from: string | undefined, to: string | undefined) {
  const tenant = await Tenant.findByPk(tenantId, { attributes: ['timezone'] })
  const today = todayIn(tenant?.timezone ?? 'America/Costa_Rica')
  const range = { from: from ?? today, to: to ?? addDays(today, 30) }
  checkStay(range.from, range.to)
  return range
}
