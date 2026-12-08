import { randomUUID } from 'node:crypto'
import { Op, UniqueConstraintError, type WhereOptions } from 'sequelize'
import { WAHA_UNANSWERED, WahaChat, WahaMessage, type WahaSenderKind } from '../models/waha.js'
import type { Id } from '../models/shared.js'
import { logger } from '../utils/logger.js'

/** Mensajes del cliente que el bot no respondió y nadie marcó atendidos todavía. */
export const toAttendWhere = (tenantId: string): WhereOptions => ({
  tenantId,
  direction: 'in',
  status: { [Op.in]: [...WAHA_UNANSWERED] },
  handledAt: null,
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

/** Una persona tomó la conversación: el bot no responde en ese chat. */
export async function isBotPaused(tenantId: Id, chatId: string): Promise<boolean> {
  return (await WahaChat.count({ where: { tenantId, chatId, botPaused: true } })) > 0
}

export async function setBotPaused(tenantId: Id, chatId: string, paused: boolean, by: Id | null): Promise<void> {
  const [chat] = await WahaChat.findOrCreate({ where: { tenantId, chatId }, defaults: { tenantId, chatId } })
  await chat.update({ botPaused: paused, pausedBy: paused ? by : null })
}
