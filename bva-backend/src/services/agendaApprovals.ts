/**
 * Citas «por aprobar» (las agendó la IA con el interruptor de aprobación encendido): una persona las
 * aprueba o las rechaza desde el panel, o vencen solas. En los tres casos se avisa al cliente por el
 * chat de WhatsApp donde pidió la cita, con el envío que ya usan los agentes.
 */
import { Op, type Transaction } from 'sequelize'
import { phoneKey, WAHA_EXPIRED_NOTE } from 'bva-agents'
import { Appointment, Customer, Service, Tenant, WahaMessage } from '../models/index.js'
import type { Id } from '../models/shared.js'
import { logger } from '../utils/logger.js'
import { availableSlots } from './availability.js'
import { sendFromAgent } from './wahaChats.js'

const DAY_MS = 86_400_000
const ACTIVE_APPROVAL = { status: 'scheduled' as const, approvalUntil: { [Op.ne]: null } }

const momentText = (date: Date, timeZone: string) =>
  date.toLocaleString('es-CR', { timeZone, weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', hour12: true })

/** Chat de WhatsApp de ese teléfono en la empresa (el último que escribió con ese número). */
async function chatOf(tenantId: Id, phone: string | null | undefined): Promise<string | null> {
  const key = phoneKey(phone)
  if (key.length < 7) return null
  const last = await WahaMessage.findOne({
    where: { tenantId, chatId: { [Op.like]: `%${key}@c.us` } },
    attributes: ['chatId'],
    order: [['id', 'DESC']],
  })
  return last?.chatId ?? null
}

type Notice = { appointment: Appointment; kind: 'approved' | 'rejected' | 'expired' }

/** Hasta 3 horarios libres del mismo servicio en la próxima semana, para ofrecer otro. */
async function otherTimes(appointment: Appointment, serviceName: string, timezone: string, now: Date): Promise<string> {
  try {
    const free = await availableSlots(String(appointment.tenantId), timezone, serviceName, now, new Date(now.getTime() + 7 * DAY_MS), null, now)
    const options = free.huecos.slice(0, 3).map((h) => `${h.fechaLocal} a las ${h.horaLocal}`)
    return options.length
      ? ` Tenemos libre: ${options.join('; ')}. Responda con el que prefiera y se lo agendamos.`
      : ' Escríbanos qué día le sirve y le buscamos otro horario.'
  } catch {
    return ' Escríbanos qué día le sirve y le buscamos otro horario.'
  }
}

/**
 * Avisa al cliente por WhatsApp. Si no se puede (sin chat o WhatsApp caído), queda en el registro y
 * la persona ve la cita en el panel: el cambio de la cita no se deshace.
 */
async function notify({ appointment, kind }: Notice, now: Date): Promise<boolean> {
  try {
    const [customer, service, tenant] = await Promise.all([
      Customer.findOne({ where: { tenantId: appointment.tenantId, id: appointment.customerId }, attributes: ['fullName', 'phone'] }),
      Service.findOne({ where: { tenantId: appointment.tenantId, id: appointment.serviceId }, attributes: ['name'] }),
      Tenant.findByPk(appointment.tenantId, { attributes: ['timezone'] }),
    ])
    const chatId = await chatOf(appointment.tenantId, customer?.phone)
    if (!chatId) return false
    const timezone = tenant?.timezone ?? 'America/Costa_Rica'
    const first = (customer?.fullName ?? '').split(' ')[0] ?? ''
    const hello = first ? `Hola, ${first}.` : 'Hola.'
    const what = `${service?.name ? `${service.name}, ` : ''}${momentText(appointment.startsAt, timezone)}`
    const text = kind === 'approved'
      ? `${hello} Su cita (${what}) quedó confirmada. Le esperamos.`
      : `${hello} Lo sentimos: no pudimos confirmar su cita (${what}).${await otherTimes(appointment, service?.name ?? '', timezone, now)}`
    // Vencida: el equipo la ve en la bandeja de WhatsApp para dar seguimiento (aunque el envío falle).
    if (kind === 'expired') {
      const lastIn = await WahaMessage.findOne({ where: { tenantId: appointment.tenantId, chatId, direction: 'in' }, order: [['id', 'DESC']] })
      await lastIn?.update({ botNote: WAHA_EXPIRED_NOTE, handledAt: null, handledBy: null })
    }
    await sendFromAgent(appointment.tenantId, chatId, text)
    return true
  } catch (error) {
    logger.warn('no se pudo avisar por WhatsApp el resultado de una cita por aprobar', { tenantId: String(appointment.tenantId), kind, error })
    return false
  }
}


/**
 * Aprueba o rechaza: el cambio es condicional (sigue «por aprobar» y vigente), así dos personas que
 * aprueban a la vez no lo hacen dos veces. Null si ya no estaba pendiente.
 */
export async function settleApproval(tenantId: Id, id: string, approve: boolean, transaction: Transaction, now = new Date()): Promise<Appointment | null> {
  const [changed] = await Appointment.update(
    approve ? { status: 'confirmed', approvalUntil: null } : { status: 'cancelled' },
    { where: { tenantId, id, ...ACTIVE_APPROVAL, approvalUntil: { [Op.gt]: now } }, transaction },
  )
  return changed ? Appointment.findOne({ where: { tenantId, id }, transaction }) : null
}

/** Avisa por WhatsApp que la cita se aprobó o se rechazó (después de guardar el cambio). */
export const notifyApproval = (appointment: Appointment, approve: boolean, now = new Date()) =>
  notify({ appointment, kind: approve ? 'approved' : 'rejected' }, now)

/** Libera los huecos de las citas «por aprobar» que vencieron y avisa al cliente y al equipo. */
export async function expireApprovals(now = new Date()): Promise<number> {
  const expired = await Appointment.findAll({ where: { ...ACTIVE_APPROVAL, approvalUntil: { [Op.lte]: now } }, limit: 100 })
  let count = 0
  for (const appointment of expired) {
    const [changed] = await Appointment.update(
      { status: 'cancelled', notes: `${appointment.notes ?? ''} · Venció sin aprobación`.trim().slice(0, 2000) },
      { where: { id: appointment.id, ...ACTIVE_APPROVAL, approvalUntil: { [Op.lte]: now } } },
    )
    if (!changed) continue
    count++
    await notify({ appointment, kind: 'expired' }, now)
  }
  return count
}
