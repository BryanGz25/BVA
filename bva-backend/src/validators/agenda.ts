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

/* ───────────── Horario de atención y días cerrados ───────────── */

/** «HH:MM» de 00:00 a 24:00. */
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$|^24:00$/
const minutesOf = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5))
export const MAX_DAY_RANGES = 21

export type DayRange = { weekday: number; opensAt: string; closesAt: string }

/** Franjas de la semana: día 0 (domingo) a 6, abre antes de cerrar, sin traslapes en el mismo día. */
export const daysRule: FieldRule<DayRange[]> = (raw) => {
  if (!Array.isArray(raw)) throw bad('Envíe las franjas del horario')
  if (raw.length > MAX_DAY_RANGES) throw bad(`Como máximo ${MAX_DAY_RANGES} franjas por semana`)
  const ranges = raw.map((item, index) => {
    const row = (item ?? {}) as Record<string, unknown>
    const label = `Franja ${index + 1}`
    const weekday = integer(row.weekday, `${label}: día`, 0, 6)
    const opensAt = String(row.opensAt ?? '')
    const closesAt = String(row.closesAt ?? '')
    if (!HHMM.test(opensAt) || opensAt === '24:00') throw bad(`${label}: la hora de apertura debe tener el formato HH:MM`)
    if (!HHMM.test(closesAt)) throw bad(`${label}: la hora de cierre debe tener el formato HH:MM`)
    if (minutesOf(closesAt) <= minutesOf(opensAt)) throw bad(`${label}: debe cerrar después de abrir`)
    return { weekday, opensAt, closesAt }
  })
  for (let day = 0; day <= 6; day++) {
    const same = ranges.filter((r) => r.weekday === day).sort((a, b) => minutesOf(a.opensAt) - minutesOf(b.opensAt))
    for (let i = 1; i < same.length; i++) {
      if (minutesOf(same[i]!.opensAt) < minutesOf(same[i - 1]!.closesAt)) throw bad('Dos franjas del mismo día se traslapan')
    }
  }
  return ranges
}

/** PUT /agenda/hours: reemplaza el horario de la empresa (staffId null) o de un profesional. */
export const hoursSchema = {
  staffId: ((value) => optionalRefId(value, 'Profesional') ?? null) satisfies FieldRule<string | null>,
  days: daysRule,
}

/** Un cierre abarca como máximo un año. */
export const MAX_CLOSURE_DAYS = 366

/** POST /agenda/closures */
export const closureSchema = {
  fromDate: ((value) => dayValue(value, 'Desde')) satisfies FieldRule<string>,
  toDate: ((value) => dayValue(value, 'Hasta')) satisfies FieldRule<string>,
  staffId: ((value) => optionalRefId(value, 'Profesional') ?? null) satisfies FieldRule<string | null>,
  reason: ((value) => optionalText(value, 'Motivo', 120)) satisfies FieldRule<string | null | undefined>,
}
export const closureOptions = {
  check: ({ fromDate, toDate }: { fromDate: string; toDate: string }) => {
    if (toDate < fromDate) throw bad('«Hasta» debe ser igual o posterior a «Desde»')
    const days = (new Date(`${toDate}T00:00:00Z`).getTime() - new Date(`${fromDate}T00:00:00Z`).getTime()) / 86_400_000 + 1
    if (days > MAX_CLOSURE_DAYS) throw bad('Un cierre abarca como máximo un año')
  },
}

/** PUT /agenda/settings — reglas de la agenda que decide la empresa (todas obligatorias). */
export const agendaSettingsSchema = {
  bookingApproval: ((value) => boolean(value, 'Agendar con aprobación')) satisfies FieldRule<boolean>,
  changeCutoffHours: ((value) => integer(value, 'Horas mínimas para mover o cancelar', 0, 168)) satisfies FieldRule<number>,
  approvalHoldHours: ((value) => integer(value, 'Horas que se guarda una cita por aprobar', 1, 72)) satisfies FieldRule<number>,
  maxBotAppointments: ((value) => integer(value, 'Citas próximas por cliente nuevo del bot', 1, 10)) satisfies FieldRule<number>,
}
