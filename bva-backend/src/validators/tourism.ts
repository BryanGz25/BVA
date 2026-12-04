/** Esquemas de turismo: propiedades, reservas, disponibilidad y ocupación. */
import { optional, partial, type FieldRule } from '../middlewares/validateRequest.js'
import { HttpError } from '../utils/httpError.js'
import { dayValue, moneyValue, nightsBetween, refId } from '../utils/tenantData.js'
import { boolean, integer, oneOf, optionalText, text } from '../utils/validate.js'
import { customerInput, listSchema, queryDay, queryId } from './common.js'

export const BOOKING_STATUSES = ['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled'] as const
export const BOOKING_CHANNELS = ['direct', 'web', 'whatsapp', 'booking', 'airbnb', 'other'] as const
export const PROPERTY_TYPES = ['room', 'cabin', 'villa', 'apartment', 'tour', 'other'] as const
export const MAX_NIGHTS = 90

const bad = (message: string) => new HttpError(400, message)

/** Una estadía: la salida después de la llegada y como máximo 90 noches. Devuelve las noches. */
export function checkStay(checkIn: string, checkOut: string): number {
  const nights = nightsBetween(checkIn, checkOut)
  if (nights < 1) throw bad('La salida debe ser posterior a la llegada')
  if (nights > MAX_NIGHTS) throw bad(`Máximo ${MAX_NIGHTS} noches por reserva`)
  return nights
}

const guests: FieldRule<number> = (value) => integer(value, 'Huéspedes', 1, 500)
const notes: FieldRule<string | null | undefined> = (value) => optionalText(value, 'Notas', 1000)

/** POST /tourism/properties */
export const newPropertySchema = {
  name: ((value) => text(value, 'Nombre', 150)) satisfies FieldRule<string>,
  type: optional((value) => oneOf(value, PROPERTY_TYPES, 'Tipo')),
  capacity: ((value) => integer(value, 'Capacidad', 1, 500)) satisfies FieldRule<number>,
  basePrice: ((value) => moneyValue(value, 'Precio por noche')) satisfies FieldRule<string>,
  address: ((value) => optionalText(value, 'Dirección', 255)) satisfies FieldRule<string | null | undefined>,
  isActive: optional((value) => boolean(value, 'Activa')),
}
export const propertyChangesSchema = partial(newPropertySchema)

/** POST /tourism/bookings { propertyId, customerId | customer, checkIn, checkOut, guests?, channel?, notes? } */
export const newBookingSchema = {
  propertyId: ((value) => refId(value, 'Propiedad')) satisfies FieldRule<string>,
  customer: customerInput,
  checkIn: ((value) => dayValue(value, 'Llegada')) satisfies FieldRule<string>,
  checkOut: ((value) => dayValue(value, 'Salida')) satisfies FieldRule<string>,
  guests: ((value) => (value === undefined ? 1 : guests(value, {}))) satisfies FieldRule<number>,
  channel: ((value) => (value === undefined ? 'direct' : oneOf(value, BOOKING_CHANNELS, 'Canal'))) satisfies FieldRule<(typeof BOOKING_CHANNELS)[number]>,
  notes,
}
export const newBookingOptions = { check: ({ checkIn, checkOut }: { checkIn: string; checkOut: string }) => void checkStay(checkIn, checkOut) }

/** PATCH /tourism/bookings/:id { checkIn?, checkOut?, status?, guests?, notes? } — la estadía final se revisa con la reserva guardada. */
export const bookingChangesSchema = {
  checkIn: optional((value) => dayValue(value, 'Llegada')),
  checkOut: optional((value) => dayValue(value, 'Salida')),
  status: optional((value) => oneOf(value, BOOKING_STATUSES, 'Estado')),
  guests: optional(guests),
  notes,
}

/** GET /tourism/bookings?from=&to=&status=&propertyId=&format=csv */
export const bookingListSchema = { ...listSchema(BOOKING_STATUSES), propertyId: queryId('Propiedad') }

/** GET /tourism/availability?from=AAAA-MM-DD&to=AAAA-MM-DD */
export const availabilitySchema = {
  from: ((value) => dayValue(value, 'Llegada')) satisfies FieldRule<string>,
  to: ((value) => dayValue(value, 'Salida')) satisfies FieldRule<string>,
}
export const availabilityOptions = { check: ({ from, to }: { from: string; to: string }) => void checkStay(from, to) }

/** GET /tourism/occupancy?from=&to= — sin fechas, los próximos 30 días en la zona horaria de la empresa. */
export const occupancySchema = { from: queryDay('Llegada'), to: queryDay('Salida') }
