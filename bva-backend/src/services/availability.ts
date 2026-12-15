/**
 * Disponibilidad de la agenda: huecos libres según el horario de atención (hora local de la
 * empresa), los días cerrados y las citas que ocupan la agenda. Todo filtrado por empresa.
 */
import { createHmac, timingSafeEqual } from 'node:crypto'
import { Op } from 'sequelize'
import { addLocalDays, fold, localClock, rankCatalog, zonedTime, type Availability, type AvailableSlot } from 'bva-agents'
import { config } from '../config/env.js'
import { BusinessClosure, BusinessHours } from '../models/agenda.js'
import { Appointment, Service, Staff } from '../models/serviceModule.js'
import type { Id } from '../models/shared.js'
import { FREE_STATUSES } from './agenda.js'

/** Un hueco empieza cada 30 minutos. */
export const SLOT_STEP_MIN = 30
/** El `slotId` vale 15 minutos: después hay que volver a consultar. */
export const SLOT_TTL_MS = 15 * 60_000
/** No se ofrece un hueco que empiece en menos de 30 minutos. */
export const SLOT_LEAD_MS = 30 * 60_000
/** Huecos por consulta y por día (así la lista no se llena con un solo día). */
export const MAX_SLOTS = 20
export const MAX_SLOTS_PER_DAY = 6

/* ---------- slotId: opaco, de una empresa y con vencimiento ---------- */

export type SlotClaim = { tenantId: string; serviceId: string; staffId: string | null; startsAt: Date }

const slotKey = () => createHmac('sha256', config.jwt.secret).update('agenda-slot-v1').digest()
const sign = (payload: string) => createHmac('sha256', slotKey()).update(payload).digest('base64url').slice(0, 22)

/** `t-servicio-profesional-inicio-vence` en base 36, más la firma. */
export function encodeSlot(claim: SlotClaim, now = new Date()): string {
  const parts = [
    BigInt(claim.tenantId).toString(36),
    BigInt(claim.serviceId).toString(36),
    claim.staffId ? BigInt(claim.staffId).toString(36) : '0',
    Math.round(claim.startsAt.getTime() / 60_000).toString(36),
    Math.round((now.getTime() + SLOT_TTL_MS) / 60_000).toString(36),
  ]
  const payload = parts.join('-')
  return `${payload}.${sign(payload)}`
}

/**
 * El hueco que representa un `slotId`, o el motivo por el que no sirve: firma mala, de otra
 * empresa o vencido. Nunca confía en el texto: la firma cubre todos los campos.
 */
export function decodeSlot(slotId: string, tenantId: Id, now = new Date()): SlotClaim | { error: string } {
  const [payload, signature] = String(slotId).trim().split('.')
  if (!payload || !signature || payload.length > 80) return { error: 'Ese hueco no existe: consulta disponibilidad de nuevo' }
  const expected = Buffer.from(sign(payload))
  const given = Buffer.from(signature)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return { error: 'Ese hueco no existe: consulta disponibilidad de nuevo' }
  const [tenant, service, staff, start, expires] = payload.split('-').map((p) => BigInt(parseInt(p, 36)))
  if (String(tenant) !== String(tenantId)) return { error: 'Ese hueco no existe: consulta disponibilidad de nuevo' }
  if (Number(expires) * 60_000 < now.getTime()) return { error: 'Ese hueco ya venció: consulta disponibilidad de nuevo' }
  return { tenantId: String(tenant), serviceId: String(service), staffId: staff ? String(staff) : null, startsAt: new Date(Number(start) * 60_000) }
}

/* ---------- Horario configurado ---------- */

/** La empresa tiene agenda para la IA: módulo de citas y al menos una franja de horario. */
export async function agendaReady(tenantId: Id, modules: readonly string[]): Promise<boolean> {
  if (!modules.includes('appointments')) return false
  return (await BusinessHours.count({ where: { tenantId } })) > 0
}

/** Servicio activo por nombre: exacto (sin tildes ni mayúsculas) o el que más palabras comparte. */
export async function findBookableService(tenantId: Id, name: string): Promise<Service | null> {
  const services = await Service.findAll({ where: { tenantId, isActive: true }, limit: 200, order: [['name', 'ASC']] })
  const key = fold(name.trim())
  const exact = services.find((s) => fold(s.name) === key)
  if (exact) return exact
  const terms = name.split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 3)
  return rankCatalog(services.map((s) => ({ name: s.name, description: s.description ?? null, row: s })), terms)[0]?.row ?? null
}

type Resource = { id: string | null; name: string | null }
type Interval = { start: number; end: number }

/** Días locales (AAAA-MM-DD) que toca el rango [from, to). */
function localDays(from: Date, to: Date, timezone: string): string[] {
  const days: string[] = []
  const last = localClock(new Date(to.getTime() - 1).toISOString(), timezone).fecha
  for (let day = localClock(from.toISOString(), timezone).fecha; day <= last && days.length < 62; day = addLocalDays(day, 1)) days.push(day)
  return days
}

const weekdayOf = (day: string) => new Date(`${day}T12:00:00.000Z`).getUTCDay()
const overlaps = (a: Interval, b: Interval) => a.start < b.end && b.start < a.end

/**
 * Huecos libres de un servicio. Profesionales: los activos (o el que se pidió por nombre); cada uno
 * usa su propio horario si lo tiene, si no el de la empresa. Sin profesionales, la empresa atiende
 * de a una cita a la vez.
 */
export async function availableSlots(
  tenantId: Id, timezone: string, serviceName: string, from: Date, to: Date, staffName: string | null | undefined, now = new Date(),
): Promise<Availability> {
  const service = await findBookableService(tenantId, serviceName)
  if (!service) return { servicio: null, duracionMin: null, huecos: [] }
  const durationMs = service.durationMin * 60_000
  const start = new Date(Math.max(from.getTime(), now.getTime() + SLOT_LEAD_MS))
  if (start >= to) return { servicio: service.name, duracionMin: service.durationMin, huecos: [] }

  const staff = await Staff.findAll({ where: { tenantId, isActive: true }, attributes: ['id', 'fullName'], order: [['fullName', 'ASC']] })
  let resources: Resource[] = staff.map((s) => ({ id: String(s.id), name: s.fullName }))
  if (staffName?.trim()) {
    const wanted = fold(staffName.trim())
    resources = resources.filter((r) => fold(r.name ?? '').includes(wanted))
    if (!resources.length) return { servicio: service.name, duracionMin: service.durationMin, huecos: [] }
  } else if (!resources.length) {
    resources = [{ id: null, name: null }]
  }

  const days = localDays(start, to, timezone)
  const [hours, closures, busy] = await Promise.all([
    BusinessHours.findAll({ where: { tenantId }, order: [['opensAt', 'ASC']] }),
    BusinessClosure.findAll({ where: { tenantId, fromDate: { [Op.lte]: days.at(-1)! }, toDate: { [Op.gte]: days[0]! } } }),
    Appointment.findAll({
      // Las citas «por aprobar» ocupan el hueco hasta que vence su plazo.
      where: {
        tenantId, status: { [Op.notIn]: FREE_STATUSES }, startsAt: { [Op.lt]: to }, endsAt: { [Op.gt]: start },
        [Op.or]: [{ approvalUntil: null }, { approvalUntil: { [Op.gt]: now } }],
      },
      attributes: ['staffId', 'startsAt', 'endsAt'],
    }),
  ])
  const companyHours = hours.filter((h) => h.staffId === null || h.staffId === undefined)

  const slots: Array<AvailableSlot & { at: number }> = []
  for (const day of days) {
    for (const resource of resources) {
      const own = resource.id ? hours.filter((h) => String(h.staffId) === resource.id) : []
      const ranges = (own.length ? own : companyHours).filter((h) => h.weekday === weekdayOf(day))
      const closed = closures.some((c) => c.fromDate <= day && c.toDate >= day && (c.staffId === null || c.staffId === undefined || String(c.staffId) === resource.id))
      if (closed) continue
      // Sin profesionales, cualquier cita ocupa la agenda; con profesionales, solo las suyas.
      const taken = busy
        .filter((a) => (resource.id === null ? true : String(a.staffId) === resource.id))
        .map((a) => ({ start: a.startsAt.getTime(), end: a.endsAt.getTime() }))
      for (const range of ranges) {
        const open = zonedTime(day, range.opensAt, timezone).getTime()
        const close = zonedTime(day, range.closesAt, timezone).getTime()
        for (let at = open; at + durationMs <= close; at += SLOT_STEP_MIN * 60_000) {
          if (at < start.getTime() || at >= to.getTime()) continue
          if (taken.some((t) => overlaps(t, { start: at, end: at + durationMs }))) continue
          const local = localClock(new Date(at).toISOString(), timezone)
          slots.push({
            at,
            slotId: encodeSlot({ tenantId: String(tenantId), serviceId: String(service.id), staffId: resource.id, startsAt: new Date(at) }, now),
            fechaLocal: local.fecha,
            horaLocal: local.hora,
            profesional: resource.name,
          })
        }
      }
    }
  }
  // Por hora; por día, como mucho MAX_SLOTS_PER_DAY, y en total MAX_SLOTS.
  slots.sort((a, b) => a.at - b.at || String(a.profesional).localeCompare(String(b.profesional), 'es'))
  const perDay = new Map<string, number>()
  const huecos: AvailableSlot[] = []
  for (const { at: _at, ...slot } of slots) {
    const used = perDay.get(slot.fechaLocal) ?? 0
    if (used >= MAX_SLOTS_PER_DAY) continue
    perDay.set(slot.fechaLocal, used + 1)
    huecos.push(slot)
    if (huecos.length === MAX_SLOTS) break
  }
  return { servicio: service.name, duracionMin: service.durationMin, huecos }
}
