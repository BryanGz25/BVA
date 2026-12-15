import { Op, type Transaction } from 'sequelize'
import { AgentFollowUp, AgentSchedule, Appointment, AuditLog, Customer, Lead, Receivable, Tenant, WahaMessage } from '../models/index.js'
import type { FollowUpEntity } from '../models/agentWork.js'
import { systemContext } from '../utils/audit.js'
import { HttpError } from '../utils/httpError.js'
import { logger } from '../utils/logger.js'
import { sendFromAgent, sendFromPanel } from './wahaChats.js'
import { waDigits, waLink } from './agentActions.js'

/*
 * Lo que pasa después de que el agente le escribe a un cliente: si la cita se confirmó, si la cuenta se
 * pagó, si el prospecto avanzó. Con eso se calcula el resultado del agente (₡ recuperados, citas
 * confirmadas…) y se decide a quién recordarle otra vez. Sin IA: todo sale de la base.
 */

const DAY_MS = 86_400_000
/** Cobros: segundo recordatorio a los 3 días del primero y tercero a los 4 días del segundo. Máximo 3. */
export const REMINDER_GAPS_DAYS = [3, 4] as const
export const MAX_REMINDERS = 3
/** Sin pago 14 días después del último recordatorio: la cuenta se da por perdida para el agente. */
const RECEIVABLE_GIVE_UP_DAYS = 14
/** Prospecto sin movimiento 14 días después del mensaje: no respondió. */
const LEAD_GIVE_UP_DAYS = 14
/** Una respuesta «sí»/«no» cuenta para la cita si llega a menos de 3 días del mensaje. */
const REPLY_WINDOW_MS = 3 * DAY_MS

export type TrackedEntity = { type: FollowUpEntity; id: string; customerName: string }

/** Acción de bitácora de cada recordatorio de cobro enviado (para la ventana de atribución del valor). */
export const REMINDER_SENT_ACTION = 'agent_follow_up.sent'

/**
 * Anota en la bitácora que salió un recordatorio de cobro: solo ids, número de intento y hora (sin
 * texto ni nombre). Si no se puede anotar, el envío sigue igual: solo se pierde la fecha para la cifra.
 */
async function logReminder(f: Pick<AgentFollowUp, 'id' | 'tenantId' | 'agentCode' | 'attempts'>, now: Date, transaction?: Transaction): Promise<void> {
  if (f.agentCode !== 'cobros') return
  try {
    const entry = { action: REMINDER_SENT_ACTION, tenantId: f.tenantId, entityType: 'agent_follow_up', entityId: f.id, metadata: { attempt: f.attempts, at: now.toISOString() } }
    await AuditLog.record(systemContext('Agente de cobros'), entry, transaction)
  } catch (error) {
    logger.warn('no se pudo anotar el recordatorio en la bitácora', { error, followUpId: String(f.id) })
  }
}

/** Anota (o suma un intento a) el seguimiento de lo que se le envió al cliente. */
export async function trackFollowUp(tenantId: string, agentCode: string, entity: TrackedEntity, chatId: string | null, now: Date, transaction?: Transaction): Promise<void> {
  const where = { tenantId, agentCode, entityType: entity.type, entityId: entity.id }
  const existing = await AgentFollowUp.findOne({ where, transaction })
  if (existing) {
    // Otro envío del mismo día (reintento, otra pestaña) no cuenta como un intento más.
    if (existing.status !== 'waiting' || now.getTime() - existing.lastSentAt.getTime() < DAY_MS / 2) return
    await existing.update({ attempts: existing.attempts + 1, lastSentAt: now, chatId: chatId ?? existing.chatId }, { transaction })
    await logReminder(existing, now, transaction)
    return
  }
  let baseline: string | null = null
  let currency: string | null = null
  if (entity.type === 'receivable') {
    const account = await Receivable.findOne({ where: { tenantId, id: entity.id }, attributes: ['paidAmount', 'currency'], transaction })
    baseline = account?.paidAmount ?? '0.00'
    currency = account?.currency ?? 'CRC'
  }
  const created = await AgentFollowUp.create({ ...where, customerName: entity.customerName.slice(0, 200), chatId, lastSentAt: now, baseline, currency }, { transaction })
  await logReminder(created, now, transaction)
}

/* ───────────── En qué terminó cada seguimiento ───────────── */

const money = (n: number) => n.toFixed(2)

async function resolveReceivable(f: AgentFollowUp, now: Date): Promise<void> {
  const account = await Receivable.findOne({ where: { tenantId: f.tenantId, id: f.entityId }, attributes: ['paidAmount', 'status'] })
  if (!account || account.status === 'cancelled') return void (await f.update({ status: 'expired', resolvedAt: now }))
  const recovered = Number(account.paidAmount) - Number(f.baseline ?? 0)
  const changes: Partial<AgentFollowUp> = {}
  if (recovered > 0 && money(recovered) !== (f.value ?? null)) Object.assign(changes, { value: money(recovered), valueAt: now })
  if (account.status === 'paid') Object.assign(changes, { status: 'won', resolvedAt: now })
  else if (f.attempts >= MAX_REMINDERS && now.getTime() - f.lastSentAt.getTime() > RECEIVABLE_GIVE_UP_DAYS * DAY_MS) {
    Object.assign(changes, { status: recovered > 0 ? 'won' : 'lost', resolvedAt: now })
  }
  if (Object.keys(changes).length) await f.update(changes)
}

async function resolveAppointment(f: AgentFollowUp, now: Date): Promise<void> {
  const appointment = await Appointment.findOne({ where: { tenantId: f.tenantId, id: f.entityId }, attributes: ['status', 'startsAt', 'price'] })
  if (!appointment) return void (await f.update({ status: 'expired', resolvedAt: now }))
  if (appointment.status === 'confirmed' || appointment.status === 'completed') return void (await f.update({ status: 'won', value: appointment.price, valueAt: now, resolvedAt: now }))
  if (appointment.status === 'cancelled' || appointment.status === 'no_show') return void (await f.update({ status: 'lost', resolvedAt: now }))
  if (appointment.startsAt <= now) await f.update({ status: 'expired', resolvedAt: now })
}

async function resolveLead(f: AgentFollowUp, now: Date): Promise<void> {
  const lead = await Lead.findOne({ where: { tenantId: f.tenantId, id: f.entityId }, attributes: ['status', 'estimatedValue', 'updatedAt'] })
  if (!lead) return void (await f.update({ status: 'expired', resolvedAt: now }))
  if (lead.status === 'qualified' || lead.status === 'won') return void (await f.update({ status: 'won', value: lead.estimatedValue ?? null, valueAt: now, resolvedAt: now }))
  if (lead.status === 'lost') return void (await f.update({ status: 'lost', resolvedAt: now }))
  if (now.getTime() - f.lastSentAt.getTime() > LEAD_GIVE_UP_DAYS * DAY_MS) await f.update({ status: 'expired', resolvedAt: now })
}

/** Revisa los seguimientos abiertos: pagos, confirmaciones y prospectos que avanzaron. */
export async function resolveFollowUps(now = new Date(), tenantId?: string): Promise<number> {
  const open = await AgentFollowUp.findAll({ where: { status: 'waiting', ...(tenantId ? { tenantId } : {}) }, order: [['lastSentAt', 'ASC']], limit: 500 })
  for (const f of open) {
    try {
      if (f.entityType === 'receivable') await resolveReceivable(f, now)
      else if (f.entityType === 'appointment') await resolveAppointment(f, now)
      else await resolveLead(f, now)
    } catch (error) {
      logger.error('no se pudo revisar un seguimiento de agente', { error, followUpId: String(f.id) })
    }
  }
  return open.length
}

/* ───────────── Respuestas «sí» / «no» a la confirmación de una cita ───────────── */

const plain = (text: string) =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[¡!¿?.,;:]/g, ' ').replace(/\s+/g, ' ').trim()

const YES = /^(si|sii+|claro|confirmo|confirmada?o?|ok|okay|okey|dale|de acuerdo|listo|perfecto|con gusto|ahi estare|ahi nos vemos|alli estare|👍|✅)( |$)/
const NO = /^(no|cancelo|cancelar|cancela|no puedo|no podre|no voy|reprogramar|cambiar la cita|mejor otro dia)( |$)/

/** «Sí» → confirma; «no» → cancela. Cualquier otro texto no se interpreta (lo atiende el bot o una persona). */
export function replyIntent(text: string): 'yes' | 'no' | null {
  const t = plain(text)
  if (!t || t.length > 60) return null
  if (NO.test(t)) return 'no'
  if (YES.test(t)) return 'yes'
  return null
}

const momentText = (date: Date, timeZone: string) =>
  new Intl.DateTimeFormat('es-CR', { timeZone, weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).format(date)

export type ReplyOutcome = { text: string; status: 'confirmed' | 'cancelled' }

/**
 * Si el cliente responde «sí» o «no» a la confirmación de su cita, la cita cambia sola y se le contesta.
 * Devuelve el texto de respuesta, o null si el mensaje no es una respuesta a una confirmación pendiente.
 */
/** El mensaje de confirmación se guarda unos instantes después de marcar el envío. */
const CONFIRMATION_ECHO_MS = 60_000

export async function answerAppointmentReply(tenantId: string, chatId: string, text: string, now = new Date()): Promise<ReplyOutcome | null> {
  const intent = replyIntent(text)
  if (!intent) return null
  // Solo la ÚLTIMA confirmación enviada a ese chat: un «sí» nunca confirma una cita vieja.
  const pending = await AgentFollowUp.findOne({
    where: { tenantId, chatId, entityType: 'appointment', lastSentAt: { [Op.gte]: new Date(now.getTime() - REPLY_WINDOW_MS) } },
    order: [['lastSentAt', 'DESC'], ['id', 'DESC']],
  })
  if (!pending || pending.status !== 'waiting') return null
  // Y solo si fue lo último que dijo el bot: si después habló de otra cosa (p. ej. ofreció huecos),
  // el «sí» responde a eso y lo atiende la IA.
  const laterOut = await WahaMessage.count({
    where: { tenantId, chatId, direction: 'out', createdAt: { [Op.gt]: new Date(pending.lastSentAt.getTime() + CONFIRMATION_ECHO_MS) } },
  })
  if (laterOut) return null
  const appointment = await Appointment.findOne({
    where: { tenantId, id: pending.entityId, status: { [Op.in]: ['scheduled', 'confirmed'] }, startsAt: { [Op.gt]: now } },
  })
  if (!appointment) return null
  const tenant = await Tenant.findByPk(tenantId, { attributes: ['timezone', 'name'] })
  const when = momentText(appointment.startsAt, tenant?.timezone ?? 'America/Costa_Rica')
  const first = pending.customerName.split(' ')[0] ?? ''
  if (intent === 'yes') {
    await appointment.update({ status: 'confirmed' })
    await pending.update({ status: 'won', value: appointment.price, valueAt: now, resolvedAt: now })
    return { status: 'confirmed', text: `¡Gracias${first ? `, ${first}` : ''}! Su cita del ${when} quedó confirmada. Le esperamos.` }
  }
  await appointment.update({ status: 'cancelled' })
  await pending.update({ status: 'lost', resolvedAt: now })
  return { status: 'cancelled', text: `Entendido${first ? `, ${first}` : ''}: cancelamos su cita del ${when}. Si desea otra fecha, escríbanos aquí y con gusto le ayudamos.` }
}

/* ───────────── Cobros: volver a recordar ───────────── */

/** ¿Le toca otro recordatorio a esta cuenta? */
export const reminderDue = (f: Pick<AgentFollowUp, 'attempts' | 'lastSentAt' | 'status'>, now: Date) =>
  f.status === 'waiting' && f.attempts < MAX_REMINDERS && now.getTime() - f.lastSentAt.getTime() >= (REMINDER_GAPS_DAYS[f.attempts - 1] ?? 99) * DAY_MS

/** El texto del recordatorio n.º 2 o 3, con el saldo actual. Sin IA: el monto sale de la base. */
export async function reminderText(f: AgentFollowUp): Promise<{ text: string; phone: string | null } | null> {
  const account = await Receivable.findOne({ where: { tenantId: f.tenantId, id: f.entityId }, include: [{ model: Customer, attributes: ['fullName', 'phone'] }] })
  if (!account || account.status === 'paid' || account.status === 'cancelled') return null
  const customer = (account as unknown as { Customer?: { fullName: string; phone: string | null } }).Customer
  const tenant = await Tenant.findByPk(f.tenantId, { attributes: ['name'] })
  const balance = Number(account.amount) - Number(account.paidAmount)
  const amount = new Intl.NumberFormat('es-CR', { style: 'currency', currency: account.currency ?? 'CRC', maximumFractionDigits: 0 }).format(balance)
  const first = (customer?.fullName ?? f.customerName).split(' ')[0]
  const text =
    f.attempts >= 2
      ? `Hola ${first}, le escribimos de ${tenant?.name ?? 'la empresa'}. La factura ${account.number} tiene un saldo pendiente de ${amount}, vencido desde el ${account.dueDate}. ¿Nos confirma hoy cuándo podrá hacer el pago? Si ya pagó, envíenos el comprobante y lo actualizamos.`
      : `Hola ${first}, le saludamos de ${tenant?.name ?? 'la empresa'}. Le recordamos que la factura ${account.number} tiene un saldo de ${amount} (venció el ${account.dueDate}). Puede pagar por SINPE Móvil o transferencia. Si ya pagó, envíenos el comprobante. ¡Gracias!`
  return { text, phone: customer?.phone ?? null }
}

/**
 * Con el envío automático de Cobros encendido, recuerda otra vez a las cuentas que les toca y que ya
 * tienen chat con la empresa. Las demás quedan en «Pendiente de usted». Devuelve cuántos salieron.
 */
export async function autoRemind(now = new Date()): Promise<number> {
  const schedules = await AgentSchedule.findAll({ where: { agentCode: 'cobros', enabled: true, autoSend: true }, attributes: ['tenantId'] })
  let sent = 0
  for (const { tenantId } of schedules) {
    const open = await AgentFollowUp.findAll({ where: { tenantId, agentCode: 'cobros', status: 'waiting', chatId: { [Op.ne]: null } }, limit: 100 })
    for (const f of open.filter((row) => reminderDue(row, now))) {
      if (!(await WahaMessage.findOne({ where: { tenantId, chatId: f.chatId! }, attributes: ['id'] }))) continue
      const message = await reminderText(f)
      if (!message) continue
      try {
        await sendFromAgent(tenantId, f.chatId!, message.text)
      } catch (error) {
        logger.warn('no se pudo enviar el recordatorio automático', { error, tenantId })
        break
      }
      await f.update({ attempts: f.attempts + 1, lastSentAt: now })
      await logReminder(f, now)
      sent++
    }
  }
  return sent
}

/* ───────────── Vuelta del reloj ───────────── */

const FOLLOW_UP_EVERY_MS = 10 * 60_000
let lastFollowUpTick = 0
let followUpBusy = false

/** Cada 10 minutos: revisa pagos, confirmaciones y prospectos, y manda los recordatorios que tocan. */
export async function runFollowUpTick(now = new Date(), force = false): Promise<void> {
  if (followUpBusy || (!force && now.getTime() - lastFollowUpTick < FOLLOW_UP_EVERY_MS)) return
  followUpBusy = true
  lastFollowUpTick = now.getTime()
  try {
    await resolveFollowUps(now)
    await autoRemind(now)
  } finally {
    followUpBusy = false
  }
}

/* ───────────── Lo que hace una persona desde «Pendiente de usted» ───────────── */

export type RemindResult = { mode: 'sent' | 'link'; url?: string }

/**
 * Recordatorio n.º 2 o 3 de un cobro desde el panel: se envía en el chat si el cliente ya le escribió a
 * la empresa; si no, se devuelve el enlace de WhatsApp con el texto listo. Suma el intento.
 */
export async function remindNow(tenantId: string, userId: string, followUpId: string, now = new Date()): Promise<RemindResult> {
  const f = await AgentFollowUp.findOne({ where: { tenantId, id: followUpId, agentCode: 'cobros', status: 'waiting' } })
  if (!f) throw new HttpError(404, 'Ese cobro ya no está pendiente')
  if (!reminderDue(f, now)) throw new HttpError(409, 'Todavía no le toca otro recordatorio a esta cuenta')
  const message = await reminderText(f)
  if (!message) {
    await resolveReceivable(f, now)
    throw new HttpError(409, 'Esta cuenta ya se pagó o se anuló')
  }
  const digits = waDigits(message.phone ?? '')
  if (!digits) throw new HttpError(422, 'Este cliente no tiene un teléfono válido registrado')
  const chatId = `${digits}@c.us`
  let result: RemindResult = { mode: 'link', url: waLink(digits, message.text) }
  if (await WahaMessage.findOne({ where: { tenantId, chatId }, attributes: ['id'] })) {
    try {
      await sendFromPanel(tenantId, chatId, message.text, userId)
      result = { mode: 'sent' }
    } catch (error) {
      if (!(error instanceof HttpError) || ![404, 409, 503].includes(error.status)) throw error
    }
  }
  await f.update({ attempts: f.attempts + 1, lastSentAt: now, chatId })
  return result
}

/** El cliente confirmó o canceló por teléfono: la persona lo anota y la cita cambia. */
export async function settleAppointment(tenantId: string, followUpId: string, outcome: 'yes' | 'no', now = new Date()): Promise<void> {
  const f = await AgentFollowUp.findOne({ where: { tenantId, id: followUpId, agentCode: 'citas', status: 'waiting' } })
  if (!f) throw new HttpError(404, 'Esa cita ya no está pendiente')
  const appointment = await Appointment.findOne({ where: { tenantId, id: f.entityId, status: { [Op.in]: ['scheduled', 'confirmed'] } } })
  if (!appointment) throw new HttpError(409, 'La cita ya cambió de estado')
  await appointment.update({ status: outcome === 'yes' ? 'confirmed' : 'cancelled' })
  await f.update(outcome === 'yes' ? { status: 'won', value: appointment.price, valueAt: now, resolvedAt: now } : { status: 'lost', resolvedAt: now })
}
