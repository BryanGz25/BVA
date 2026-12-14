/** Esquemas de la agenda: servicios, profesionales y citas. */
import { optional, partial, type FieldRule } from '../middlewares/validateRequest.js'
import { HttpError } from '../utils/httpError.js'
import { dayValue, moneyValue, optionalEmail, optionalRefId, phoneValue, refId } from '../utils/tenantData.js'
import { boolean, dateValue, integer, oneOf, optionalText, text } from '../utils/validate.js'
import { customerInput, listSchema, queryId } from './common.js'

export const APPOINTMENT_STATUSES = ['scheduled', 'confirmed', 'completed', 'cancelled', 'no_show'] as const
/** Una cita no dura más de un día. */
export const MAX_APPOINTMENT_MS = 24 * 3600_000

const bad = (message: string) => new HttpError(400, message)
const isActive = optional((value) => boolean(value, 'Activo'))
const notes: FieldRule<string | null | undefined> = (value) => optionalText(value, 'Notas', 1000)
const optionalDate =
  (label: string): FieldRule<Date | null | undefined> =>
  (value) => (value === undefined ? undefined : value === null || value === '' ? null : dateValue(value, label))

/** Si vienen inicio y fin, el fin va después y la cita dura como máximo 24 horas. */
const checkRange = ({ startsAt, endsAt }: { startsAt?: Date; endsAt?: Date | null }) => {
  if (!startsAt || !endsAt) return
  if (endsAt <= startsAt) throw bad('La cita debe terminar después de empezar')
  if (endsAt.getTime() - startsAt.getTime() > MAX_APPOINTMENT_MS) throw bad('Una cita no puede durar más de 24 horas')
}

/** POST /agenda/services */
export const newServiceSchema = {
  name: ((value) => text(value, 'Nombre', 120)) satisfies FieldRule<string>,
  description: ((value) => optionalText(value, 'Descripción', 1000)) satisfies FieldRule<string | null | undefined>,
  durationMin: ((value) => integer(value, 'Duración (minutos)', 5, 1440)) satisfies FieldRule<number>,
  price: ((value) => moneyValue(value, 'Precio')) satisfies FieldRule<string>,
  isActive,
}
export const serviceChangesSchema = partial(newServiceSchema)

/** POST /agenda/staff */
export const newStaffSchema = {
  fullName: ((value) => text(value, 'Nombre', 150)) satisfies FieldRule<string>,
  specialty: ((value) => optionalText(value, 'Especialidad', 120)) satisfies FieldRule<string | null | undefined>,
  monthlySalary: ((value) => (value === undefined ? undefined : value === null || value === '' ? null : moneyValue(value, 'Salario mensual'))) satisfies FieldRule<string | null | undefined>,
  hiredOn: ((value) => (value === undefined ? undefined : value === null || value === '' ? null : dayValue(value, 'Fecha de ingreso'))) satisfies FieldRule<string | null | undefined>,
  email: ((value) => optionalEmail(value)) satisfies FieldRule<string | null | undefined>,
  phone: ((value) => phoneValue(value)) satisfies FieldRule<string | null | undefined>,
  isActive,
}
export const staffChangesSchema = partial(newStaffSchema)

/** POST /agenda/appointments { customerId | customer, serviceId, staffId?, startsAt, endsAt?, notes? } */
export const newAppointmentSchema = {
  customer: customerInput,
  serviceId: ((value) => refId(value, 'Servicio')) satisfies FieldRule<string>,
  staffId: ((value) => optionalRefId(value, 'Profesional') ?? null) satisfies FieldRule<string | null>,
  startsAt: ((value) => dateValue(value, 'Inicio')) satisfies FieldRule<Date>,
  endsAt: optionalDate('Fin'),
  notes,
}
export const newAppointmentOptions = { check: checkRange }

/** PATCH /agenda/appointments/:id { startsAt?, endsAt?, staffId?, status?, notes? } */
export const appointmentChangesSchema = {
  startsAt: optional((value) => dateValue(value, 'Inicio')),
  endsAt: optionalDate('Fin'),
  staffId: ((value) => optionalRefId(value, 'Profesional')) satisfies FieldRule<string | null | undefined>,
  status: optional((value) => oneOf(value, APPOINTMENT_STATUSES, 'Estado')),
  notes,
}
export const appointmentChangesOptions = { check: checkRange }

/** GET /agenda/appointments?from=&to=&status=&staffId=&q=&format=csv — por defecto, 7 días desde hoy; máximo un año. */
const list = listSchema(APPOINTMENT_STATUSES)
const startOfToday = () => new Date(new Date().setUTCHours(0, 0, 0, 0))
const rangeFrom: FieldRule<Date> = (value, query) => list.from(value, query) ?? startOfToday()
export const appointmentListSchema = {
  ...list,
  from: rangeFrom,
  to: ((value, query) => list.to(value, query) ?? new Date(rangeFrom(query.from, query).getTime() + 7 * 86_400_000)) satisfies FieldRule<Date>,
  staffId: queryId('Profesional'),
}
export const appointmentListOptions = {
  check: ({ from, to }: { from: Date; to: Date }) => {
    if (to.getTime() - from.getTime() > 370 * 86_400_000) throw bad('El rango máximo es de un año')
  },
}
