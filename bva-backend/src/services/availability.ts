/**
 * Disponibilidad de la agenda: huecos libres según el horario de atención (hora local de la
 * empresa), los días cerrados y las citas que ocupan la agenda. Todo filtrado por empresa.
 */
import { createHmac, timingSafeEqual } from 'node:crypto'
import { Op } from 'sequelize'
import { addLocalDays, fold, localClock, partOfDay, rankCatalog, zonedTime, type Availability, type AvailableSlot, type SlotPreference } from 'bva-agents'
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
/** Horarios distintos por consulta y por día (así la lista no se llena con un solo día). Ver pickTimes. */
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
 * de a una cita a la vez. Varios profesionales libres a la misma hora cuentan como un solo horario.
 * `preference`: hora o franja que pidió el cliente (hora local); sin ella, horarios repartidos en el día.
 */
export async function availableSlots(
  tenantId: Id, timezone: string, serviceName: string, from: Date, to: Date, staffName: string | null | undefined, now = new Date(),
  preference: SlotPreference | null = null,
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

  // Un horario libre por instante: si varios profesionales están libres, se asigna el que tiene
  // menos citas ese día (y, a igualdad, por nombre). Así la lista nunca repite una hora.
  const byTime = new Map<number, FreeTime>()
  for (const day of days) {
    for (const resource of resources) {
      const own = resource.id ? hours.filter((h) => String(h.staffId) === resource.id) : []
      const ranges = (own.length ? own : companyHours).filter((h) => h.weekday === weekdayOf(day))
      const closed = closures.some((c) => c.fromDate <= day && c.toDate >= day && (c.staffId === null || c.staffId === undefined || String(c.staffId) === resource.id))
      if (closed || !ranges.length) continue
      // Sin profesionales, cualquier cita ocupa la agenda; con profesionales, solo las suyas.
      const mine = busy.filter((a) => (resource.id === null ? true : String(a.staffId) === resource.id))
      const taken = mine.map((a) => ({ start: a.startsAt.getTime(), end: a.endsAt.getTime() }))
      const load = mine.filter((a) => localClock(a.startsAt.toISOString(), timezone).fecha === day).length
      for (const range of ranges) {
        const open = zonedTime(day, range.opensAt, timezone).getTime()
        const close = zonedTime(day, range.closesAt, timezone).getTime()
        for (let at = open; at + durationMs <= close; at += SLOT_STEP_MIN * 60_000) {
          if (at < start.getTime() || at >= to.getTime()) continue
          if (taken.some((t) => overlaps(t, { start: at, end: at + durationMs }))) continue
          const current = byTime.get(at)
          if (current && (current.load < load || (current.load === load && String(current.resource.name).localeCompare(String(resource.name), 'es') <= 0))) continue
          const local = localClock(new Date(at).toISOString(), timezone)
          byTime.set(at, { at, fecha: local.fecha, hora: local.hora, resource, load })
        }
      }
    }
  }
  const free = [...byTime.values()].sort((a, b) => a.at - b.at)
  const { chosen, pedido } = pickTimes(free, preference ?? null)
  const huecos: AvailableSlot[] = chosen.map((t) => ({
    slotId: encodeSlot({ tenantId: String(tenantId), serviceId: String(service.id), staffId: t.resource.id, startsAt: new Date(t.at) }, now),
    fechaLocal: t.fecha,
    horaLocal: t.hora,
    profesional: t.resource.name,
  }))
  return { servicio: service.name, duracionMin: service.durationMin, huecos, horariosLibres: free.length, pedido }
}

/** Un horario libre (ya con el profesional asignado). */
export type FreeTime = { at: number; fecha: string; hora: string; resource: Resource; load: number }

const minutesOf = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5))

/** Hasta `k` elementos repartidos de punta a punta (el primero, el último y los del medio a igual distancia). */
export function spread<T>(items: readonly T[], k: number): T[] {
  if (items.length <= k) return [...items]
  if (k <= 1) return items.slice(0, k)
  const picked = new Set<number>()
  for (let i = 0; i < k; i++) picked.add(Math.round((i * (items.length - 1)) / (k - 1)))
  return [...picked].sort((a, b) => a - b).map((i) => items[i]!)
}

/**
 * Elige qué horarios ver de cada día (como mucho MAX_SLOTS_PER_DAY por día y MAX_SLOTS en total),
 * en orden de hora:
 * - con hora: los más cercanos a esa hora (antes y después), con ella primero si está libre;
 * - con franja: los de esa parte del día, repartidos; si no hay ninguno, repartidos en todo el día;
 * - sin preferencia: repartidos de la apertura al cierre (no solo los primeros).
 * `pedido.hayEspacio` dice si la hora (o franja) pedida tiene algún horario libre en el rango.
 */
export function pickTimes(free: readonly FreeTime[], preference: SlotPreference | null): { chosen: FreeTime[]; pedido: Availability['pedido'] } {
  const days = new Map<string, FreeTime[]>()
  for (const t of free) days.set(t.fecha, [...(days.get(t.fecha) ?? []), t])
  const hora = preference?.hora ?? null
  const franja = hora ? null : preference?.franja ?? null
  const inPart = franja ? free.filter((t) => partOfDay(t.hora) === franja) : []
  const hayEspacio = hora ? free.some((t) => t.hora === hora) : franja ? inPart.length > 0 : true

  const chosen: FreeTime[] = []
  for (const list of days.values()) {
    let picked: FreeTime[]
    if (hora) {
      const target = minutesOf(hora)
      picked = [...list]
        .sort((a, b) => Math.abs(minutesOf(a.hora) - target) - Math.abs(minutesOf(b.hora) - target) || a.at - b.at)
        .slice(0, MAX_SLOTS_PER_DAY)
    } else if (franja && inPart.length) {
      picked = spread(list.filter((t) => partOfDay(t.hora) === franja), MAX_SLOTS_PER_DAY)
    } else {
      picked = spread(list, MAX_SLOTS_PER_DAY)
    }
    chosen.push(...picked.sort((a, b) => a.at - b.at))
    if (chosen.length >= MAX_SLOTS) break
  }
  return { chosen: chosen.slice(0, MAX_SLOTS), pedido: hora || franja ? { hora, franja, hayEspacio } : null }
}
