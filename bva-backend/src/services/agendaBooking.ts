/**
 * Citas que agenda, mueve o cancela el agente de atención (WhatsApp). Todo pasa en una transacción
 * con bloqueo: dos reservas al mismo hueco nunca entran las dos. El cliente sale siempre del número
 * verificado del chat (o de los clientes de ese número), nunca de lo que escriba la IA.
 */
import { Op, type Transaction } from 'sequelize'
import { AgentInputError, localClock, phoneKey, type AgendaChange, type BookingResult, type NewBooking } from 'bva-agents'
import { Appointment, Customer, Service, Staff, Tenant } from '../models/index.js'
import { agendaRules, type AgendaRules } from '../models/agenda.js'
import type { Id } from '../models/shared.js'
import { HttpError } from '../utils/httpError.js'
import { auditedAs, systemContext } from '../utils/audit.js'
import { assertStaffFree, bookableService, FREE_STATUSES } from './agenda.js'
import { decodeSlot, type SlotClaim } from './availability.js'

const HOUR_MS = 3_600_000
/** Una cita «por aprobar» deja de guardar el hueco a más tardar 2 horas antes de empezar. */
export const APPROVAL_MARGIN_MS = 2 * HOUR_MS
/** Nota del cliente que crea el bot: así el equipo lo distingue (y se le aplica el tope de citas). */
export const BOT_CUSTOMER_NOTE = 'Creado por el bot de WhatsApp'
const BOT = systemContext('Agente de atención (WhatsApp)')

/** Nombre que da la persona: con letras, de largo razonable, sin enlaces ni correos. */
export function validName(raw: string | null | undefined): string | null {
  const name = String(raw ?? '').replace(/\s+/g, ' ').trim()
  if (name.length < 2 || name.length > 60) return null
  if (/https?:|www\.|@|\.(com|net|org|io|co|cr)\b/i.test(name)) return null
  if (!/\p{L}/u.test(name) || /\d{3,}/.test(name)) return null
  return name
}

/** Cita «por aprobar»: guarda el hueco hasta este instante (o nada si no queda margen). */
export const approvalDeadline = (rules: AgendaRules, startsAt: Date, now: Date): Date =>
  new Date(Math.min(now.getTime() + rules.approvalHoldHours * HOUR_MS, startsAt.getTime() - APPROVAL_MARGIN_MS))

/** Estados que ocupan la agenda, sin contar las citas «por aprobar» que ya vencieron. */
const occupying = (now: Date) => ({
  status: { [Op.notIn]: FREE_STATUSES },
  [Op.or]: [{ approvalUntil: null }, { approvalUntil: { [Op.gt]: now } }],
})

function claimOf(slotId: string, tenantId: Id, now: Date): SlotClaim {
  const claim = decodeSlot(slotId, tenantId, now)
  if ('error' in claim) throw new AgentInputError(claim.error)
  if (claim.startsAt.getTime() <= now.getTime()) throw new AgentInputError('Ese hueco ya pasó: consulta disponibilidad de nuevo')
  return claim
}

/**
 * Bloquea el hueco. Con profesional: su fila y sus citas (`assertStaffFree`). Sin profesional
 * (empresa sin personal): la fila de la empresa, y choca con cualquier cita.
 */
async function lockSlot(tenantId: Id, staffId: string | null, startsAt: Date, endsAt: Date, excludeId: Id | null, now: Date, transaction: Transaction) {
  try {
    if (staffId) {
      await assertStaffFree(String(tenantId), staffId, startsAt, endsAt, excludeId, transaction)
      return
    }
    await Tenant.findOne({ where: { id: tenantId }, attributes: ['id'], lock: transaction.LOCK.UPDATE, transaction })
    const clash = await Appointment.findOne({
      where: { tenantId, ...occupying(now), startsAt: { [Op.lt]: endsAt }, endsAt: { [Op.gt]: startsAt }, ...(excludeId ? { id: { [Op.ne]: excludeId } } : {}) },
      lock: transaction.LOCK.UPDATE,
      transaction,
    })
    if (clash) throw new HttpError(409, 'Ese horario ya está ocupado')
  } catch (error) {
    if (error instanceof HttpError && error.status === 409) throw new AgentInputError('Ese hueco ya se ocupó: consulta disponibilidad de nuevo y ofrece otro')
    throw error
  }
}

/** Clientes activos con ese teléfono (comparando solo los dígitos), el más antiguo primero. */
async function customersByPhone(tenantId: Id, phone: string, transaction?: Transaction): Promise<Customer[]> {
  const key = phoneKey(phone)
  if (key.length < 7) return []
  const rows = await Customer.findAll({
    where: { tenantId, isActive: true, phone: { [Op.like]: `%${key.slice(-4)}` } },
    order: [['id', 'ASC']],
    limit: 50,
    transaction,
  })
  return rows.filter((c) => phoneKey(c.phone) === key)
}

async function resultOf(appointment: Appointment, timezone: string, transaction?: Transaction): Promise<BookingResult> {
  const [service, staff] = await Promise.all([
    Service.findOne({ where: { id: appointment.serviceId, tenantId: appointment.tenantId }, attributes: ['name'], transaction }),
    appointment.staffId ? Staff.findOne({ where: { id: appointment.staffId, tenantId: appointment.tenantId }, attributes: ['fullName'], transaction }) : null,
  ])
  const clock = localClock(appointment.startsAt.toISOString(), timezone)
  return {
    citaId: String(appointment.id),
    servicio: service?.name ?? '',
    fechaLocal: clock.fecha,
    horaLocal: clock.hora,
    profesional: staff?.fullName ?? null,
    porAprobar: Boolean(appointment.approvalUntil && appointment.status === 'scheduled'),
  }
}

/** Agenda en el hueco. Reutiliza al cliente de ese número o lo crea con el nombre que dio. */
export async function bookAppointment(tenantId: Id, timezone: string, booking: NewBooking, now = new Date()): Promise<BookingResult> {
  const claim = claimOf(booking.slotId, tenantId, now)
  const rules = await agendaRules(tenantId)
  const approvalUntil = rules.bookingApproval ? approvalDeadline(rules, claim.startsAt, now) : null
  if (approvalUntil && approvalUntil.getTime() <= now.getTime()) {
    throw new AgentInputError('Ese hueco es muy pronto para apartarlo mientras se aprueba: ofrece uno más adelante')
  }
  return auditedAs(BOT, async (transaction) => {
    const service = await bookableService(String(tenantId), claim.serviceId, transaction)
    const startsAt = claim.startsAt
    const endsAt = new Date(startsAt.getTime() + service.durationMin * 60_000)
    await lockSlot(tenantId, claim.staffId, startsAt, endsAt, null, now, transaction)

    let customer = (await customersByPhone(tenantId, booking.phone, transaction))[0] ?? null
    let created = false
    if (!customer) {
      const name = validName(booking.name)
      if (!name) throw new AgentInputError('Falta un nombre válido de la persona (solo su nombre, sin enlaces): pídeselo antes de agendar')
      customer = await Customer.create({ tenantId, fullName: name, phone: booking.phone, source: 'whatsapp', notes: BOT_CUSTOMER_NOTE }, { transaction })
      created = true
    }
    // Tope de citas futuras para los clientes que creó el bot (evita que alguien llene la agenda).
    if (!created && (customer.notes ?? '').startsWith(BOT_CUSTOMER_NOTE)) {
      const active = await Appointment.count({ where: { tenantId, customerId: customer.id, startsAt: { [Op.gt]: now }, ...occupying(now) }, transaction })
      if (active >= rules.maxBotAppointments) {
        throw new AgentInputError(`Esta persona ya tiene ${active} citas próximas: otra la agenda una persona de la empresa (escala)`)
      }
    }
    const appointment = await Appointment.create({
      tenantId, customerId: customer.id, serviceId: service.id, staffId: claim.staffId, startsAt, endsAt, price: service.price,
      notes: booking.notes ? `[WhatsApp] ${booking.notes}` : '[WhatsApp]',
      status: 'scheduled', approvalUntil, bookedVia: 'whatsapp',
    }, { transaction })
    return {
      result: await resultOf(appointment, timezone, transaction),
      entry: {
        action: 'appointment.bot_booked', tenantId, entityType: 'appointment', entityId: appointment.id,
        metadata: { customerCreated: created, pendingApproval: Boolean(approvalUntil) },
      },
    }
  })
}

/** Cita activa de esos clientes, bloqueada. Nunca la de otra persona. */
async function ownAppointment(tenantId: Id, customerIds: string[], appointmentId: string, transaction: Transaction): Promise<Appointment> {
  if (!customerIds.length) throw new AgentInputError('Esta persona no es cliente: no tiene citas que cambiar')
  const appointment = await Appointment.findOne({
    where: { tenantId, id: appointmentId, customerId: { [Op.in]: customerIds } },
    lock: transaction.LOCK.UPDATE,
    transaction,
  })
  if (!appointment) throw new AgentInputError('Esa cita no es de esta persona')
  if (!['scheduled', 'confirmed'].includes(appointment.status)) throw new AgentInputError('Esa cita ya no está activa')
  return appointment
}

/** ¿Falta poco para la cita? Entonces la cambia una persona. */
const tooClose = (appointment: Appointment, rules: AgendaRules, now: Date) =>
  appointment.startsAt.getTime() - now.getTime() < rules.changeCutoffHours * HOUR_MS

const forPerson = (rules: AgendaRules, cita: BookingResult): AgendaChange => ({
  hecho: false,
  requierePersona: true,
  motivo: `Faltan menos de ${rules.changeCutoffHours} horas para la cita: el cambio lo hace una persona de la empresa`,
  cita,
})

/** Mueve la cita a otro hueco del mismo servicio. */
export async function rescheduleAppointment(
  tenantId: Id, timezone: string, change: { customerIds: string[]; appointmentId: string; slotId: string }, now = new Date(),
): Promise<AgendaChange> {
  const claim = claimOf(change.slotId, tenantId, now)
  const rules = await agendaRules(tenantId)
  return auditedAs(BOT, async (transaction) => {
    const appointment = await ownAppointment(tenantId, change.customerIds, change.appointmentId, transaction)
    if (tooClose(appointment, rules, now)) {
      return { result: forPerson(rules, await resultOf(appointment, timezone, transaction)), entry: [] }
    }
    if (String(appointment.serviceId) !== claim.serviceId) throw new AgentInputError('Ese hueco es de otro servicio: consulta disponibilidad con el servicio de la cita')
    const service = await bookableService(String(tenantId), claim.serviceId, transaction)
    const endsAt = new Date(claim.startsAt.getTime() + service.durationMin * 60_000)
    await lockSlot(tenantId, claim.staffId, claim.startsAt, endsAt, appointment.id, now, transaction)
    const before = appointment.startsAt
    // Si esperaba aprobación, sigue esperándola (con el plazo recalculado para la nueva hora).
    const approvalUntil = appointment.approvalUntil && appointment.status === 'scheduled'
      ? new Date(Math.min(appointment.approvalUntil.getTime(), claim.startsAt.getTime() - APPROVAL_MARGIN_MS))
      : appointment.approvalUntil
    await appointment.update({ startsAt: claim.startsAt, endsAt, staffId: claim.staffId, approvalUntil, bookedVia: 'whatsapp' }, { transaction })
    return {
      result: { hecho: true, requierePersona: false, motivo: null, cita: await resultOf(appointment, timezone, transaction) },
      entry: { action: 'appointment.bot_moved', tenantId, entityType: 'appointment', entityId: appointment.id, metadata: { from: before, to: claim.startsAt } },
    }
  })
}

/** Cancela la cita. */
export async function cancelAppointment(
  tenantId: Id, timezone: string, change: { customerIds: string[]; appointmentId: string; reason: string | null }, now = new Date(),
): Promise<AgendaChange> {
  const rules = await agendaRules(tenantId)
  return auditedAs(BOT, async (transaction) => {
    const appointment = await ownAppointment(tenantId, change.customerIds, change.appointmentId, transaction)
    const cita = await resultOf(appointment, timezone, transaction)
    if (tooClose(appointment, rules, now)) return { result: forPerson(rules, cita), entry: [] }
    const reason = change.reason ? ` · Cancelada por WhatsApp: ${change.reason}` : ' · Cancelada por WhatsApp'
    await appointment.update({ status: 'cancelled', notes: `${appointment.notes ?? ''}${reason}`.trim().slice(0, 2000) }, { transaction })
    return {
      result: { hecho: true, requierePersona: false, motivo: null, cita },
      entry: { action: 'appointment.bot_cancelled', tenantId, entityType: 'appointment', entityId: appointment.id },
    }
  })
}
