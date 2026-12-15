import { randomUUID } from 'node:crypto'
import { Op, UniqueConstraintError, type WhereOptions } from 'sequelize'
import { WAHA_UNANSWERED, WahaChat, WahaMessage, type WahaSenderKind } from '../models/waha.js'
import type { Id } from '../models/shared.js'
import { logger } from '../utils/logger.js'
import { config } from '../config/env.js'
import { WAHA_APPOINTMENT_NOTE, WAHA_APPROVAL_NOTE, WAHA_EXPIRED_NOTE } from 'bva-agents'

/** Notas del bot que dejan el mensaje por atender aunque el bot ya haya contestado. */
export const WAHA_FOLLOW_UP_NOTES = [WAHA_APPOINTMENT_NOTE, WAHA_APPROVAL_NOTE, WAHA_EXPIRED_NOTE] as const

/** Mensajes del cliente que el bot no respondió y nadie marcó atendidos todavía. */
export const toAttendWhere = (tenantId: string): WhereOptions => ({
  tenantId,
  direction: 'in',
  handledAt: null,
  // Sin respuesta, o pide una cita: el bot contestó que una persona confirma el horario; o una cita
  // quedó por aprobar, o venció sin aprobarse.
  [Op.or]: [{ status: { [Op.in]: [...WAHA_UNANSWERED] } }, { botNote: { [Op.in]: [...WAHA_FOLLOW_UP_NOTES] } }],
})

/**
 * Un mensaje que sale vuelve de WAHA como evento propio (`message.any`, fromMe). El mismo texto en
 * el mismo chat dentro de esta ventana se toma como el mismo mensaje: así no aparece dos veces.
 */
const ECHO_MS = 120_000

export type Outgoing = { tenantId: Id; session: string; chatId: string; text: string }

const sameRecent = ({ tenantId, session, chatId, text }: Outgoing) => ({
  tenantId,
  session,
  chatId,
  text,
  direction: 'out' as const,
  createdAt: { [Op.gt]: new Date(Date.now() - ECHO_MS) },
})

/** Identificador del mensaje en la respuesta de WAHA (cambia de forma según el motor). */
export function sentIdOf(response: unknown): string | null {
  const id = (response as { id?: unknown } | null)?.id
  const value = typeof id === 'string' ? id : (id as { _serialized?: unknown } | null)?._serialized
  return typeof value === 'string' && value.length > 0 && value.length <= 191 ? value : null
}

/**
 * Guarda un mensaje que envió el bot o una persona desde el panel. Si su eco ya llegó como
 * mensaje «del teléfono», solo corrige quién lo envió.
 */
export async function recordOutgoing(message: Outgoing, sender: Exclude<WahaSenderKind, 'customer' | 'phone'>, sentBy: Id | null, response: unknown): Promise<void> {
  try {
    const echo = await WahaMessage.findOne({ where: { ...sameRecent(message), sender: 'phone' }, order: [['id', 'DESC']] })
    if (echo) {
      await echo.update({ sender, sentBy })
      return
    }
    const messageId = sentIdOf(response) ?? `bva-${randomUUID()}`
    await WahaMessage.create({ ...message, messageId, direction: 'out', sender, sentBy, status: 'sent' })
  } catch (error) {
    if (error instanceof UniqueConstraintError) return
    // El mensaje ya salió: no guardarlo solo afecta la vista de chats.
    logger.warn('no se pudo guardar un mensaje enviado por WhatsApp', { tenantId: String(message.tenantId), error })
  }
}

/** Eco de un mensaje propio: si ya está guardado (bot o panel), no se repite. */
export async function isKnownOutgoing(message: Outgoing): Promise<boolean> {
  return (await WahaMessage.count({ where: sameRecent(message) })) > 0
}

/** Mensajes que escribió una persona: desde el panel o directo en el teléfono de la empresa. */
const HUMAN_SENDERS = ['person', 'phone'] as const
const pauseMs = () => config.agents.whatsappPauseHours * 3_600_000

/** ¿Una persona escribió en el chat desde `since`? */
async function humanRepliedSince(tenantId: Id, chatId: string, since: Date): Promise<boolean> {
  return (await WahaMessage.count({ where: { tenantId, chatId, direction: 'out', sender: { [Op.in]: [...HUMAN_SENDERS] }, createdAt: { [Op.gte]: since } } })) > 0
}

/**
 * La pausa que puso la IA (pausedBy null) vence a las N horas si ninguna persona respondió desde
 * que empezó. Si una persona respondió, o la pausó una persona desde el panel, sigue hasta que
 * alguien reanude el bot.
 */
async function pauseExpired(chat: WahaChat, now: Date): Promise<boolean> {
  if (chat.pausedBy !== null && chat.pausedBy !== undefined) return false
  const since = chat.pausedAt ?? chat.updatedAt
  if (now.getTime() - since.getTime() < pauseMs()) return false
  return !(await humanRepliedSince(chat.tenantId, chat.chatId, since))
}

/** Pausas vigentes entre estos chats; las vencidas se levantan. */
export async function pausedChats(tenantId: Id, chatIds: string[], now = new Date()): Promise<Set<string>> {
  if (!chatIds.length) return new Set()
  const rows = await WahaChat.findAll({ where: { tenantId, chatId: { [Op.in]: chatIds }, botPaused: true } })
  const paused = new Set<string>()
  for (const chat of rows) {
    if (await pauseExpired(chat, now)) await chat.update({ botPaused: false, pausedBy: null, pausedAt: null })
    else paused.add(chat.chatId)
  }
  return paused
}

/**
 * El bot no responde en el chat: está en pausa (y no venció) o una persona escribió en las últimas
 * N horas (así no habla encima de quien atiende desde el teléfono). Si alguien reanudó el bot desde
 * el panel, solo cuenta lo que se escribió después.
 */
export async function isBotPaused(tenantId: Id, chatId: string, now = new Date()): Promise<boolean> {
  if ((await pausedChats(tenantId, [chatId], now)).size) return true
  const chat = await WahaChat.findOne({ where: { tenantId, chatId }, attributes: ['updatedAt'] })
  const window = now.getTime() - pauseMs()
  const since = Math.max(window, chat?.updatedAt.getTime() ?? window)
  return humanRepliedSince(tenantId, chatId, new Date(since))
}

export async function setBotPaused(tenantId: Id, chatId: string, paused: boolean, by: Id | null): Promise<void> {
  const [chat] = await WahaChat.findOrCreate({ where: { tenantId, chatId }, defaults: { tenantId, chatId } })
  await chat.update({ botPaused: paused, pausedBy: paused ? by : null, pausedAt: paused ? new Date() : null })
}
