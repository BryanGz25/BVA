import { Op, col, fn } from 'sequelize'
import { createWahaClient } from 'bva-agents'
import { config } from '../config/env.js'
import { WahaChat, WahaMessage } from '../models/waha.js'
import type { Id } from '../models/shared.js'
import { HttpError } from '../utils/httpError.js'
import { ownerOfSession, type WahaSender } from './wahaService.js'
import { recordOutgoing, setBotPaused, toAttendWhere } from './wahaOutbox.js'

/** Chats que muestra la lista (los de actividad más reciente) y mensajes por página. */
export const CHAT_LIST_LIMIT = 60
export const CHAT_PAGE = 50

let senderOverride: WahaSender | null = null

/** Solo para pruebas: reemplaza el envío a WAHA (null para volver al real). */
export function setChatSenderForTests(sender: WahaSender | null): void {
  senderOverride = sender
}

export type ChatSummary = {
  chatId: string
  name: string | null
  last: { text: string; direction: 'in' | 'out'; sender: string; at: Date }
  toAttend: number
  botPaused: boolean
  /** Lo último que entendió la IA que quiere el cliente (compra, cita, queja…), si lo sabe. */
  intent: string | null
}

/** Conversaciones de la empresa, la más reciente primero. */
export async function listChats(tenantId: Id): Promise<ChatSummary[]> {
  const lastId = fn('MAX', col('id'))
  const groups = (await WahaMessage.findAll({
    attributes: ['chatId', [lastId, 'lastId']],
    where: { tenantId },
    group: ['chatId'],
    order: [[lastId, 'DESC']],
    limit: CHAT_LIST_LIMIT,
    raw: true,
  })) as unknown as { chatId: string; lastId: Id }[]
  if (!groups.length) return []
  const chatIds = groups.map((g) => g.chatId)
  const [lasts, pending, named, paused, intents] = await Promise.all([
    WahaMessage.findAll({ where: { tenantId, id: groups.map((g) => g.lastId) } }),
    WahaMessage.findAll({
      attributes: ['chatId', [fn('COUNT', col('id')), 'count']],
      where: { ...(toAttendWhere(String(tenantId)) as object), chatId: chatIds },
      group: ['chatId'],
      raw: true,
    }) as unknown as Promise<{ chatId: string; count: number | string }[]>,
    WahaMessage.findAll({
      attributes: ['chatId', 'contactName'],
      where: { tenantId, chatId: chatIds, direction: 'in', contactName: { [Op.ne]: null } },
      order: [['id', 'DESC']],
      limit: 1000,
    }),
    WahaChat.findAll({ where: { tenantId, chatId: chatIds, botPaused: true } }),
    WahaMessage.findAll({
      attributes: ['chatId', 'intent'],
      where: { tenantId, chatId: chatIds, direction: 'in', intent: { [Op.ne]: null } },
      order: [['id', 'DESC']],
      limit: 1000,
    }),
  ])
  const lastOf = new Map(lasts.map((m) => [m.chatId, m]))
  const countOf = new Map(pending.map((p) => [p.chatId, Number(p.count)]))
  const nameOf = new Map<string, string>()
  for (const m of named) if (!nameOf.has(m.chatId) && m.contactName) nameOf.set(m.chatId, m.contactName)
  const pausedSet = new Set(paused.map((c) => c.chatId))
  const intentOf = new Map<string, string>()
  for (const m of intents) if (!intentOf.has(m.chatId) && m.intent) intentOf.set(m.chatId, m.intent)
  return groups.flatMap(({ chatId }) => {
    const last = lastOf.get(chatId)
    if (!last) return []
    return [{
      chatId,
      name: nameOf.get(chatId) ?? null,
      last: { text: last.text.slice(0, 140), direction: last.direction, sender: last.sender, at: last.createdAt },
      toAttend: countOf.get(chatId) ?? 0,
      botPaused: pausedSet.has(chatId),
      intent: intentOf.get(chatId) ?? null,
    }]
  })
}

/** Mensajes de un chat en orden de llegada; `before` pagina hacia atrás. */
export async function chatMessages(tenantId: Id, chatId: string, before?: string) {
  const rows = await WahaMessage.findAll({
    where: { tenantId, chatId, ...(before ? { id: { [Op.lt]: before } } : {}) },
    order: [['id', 'DESC']],
    limit: CHAT_PAGE,
  })
  if (!rows.length && !before) throw new HttpError(404, 'Chat no encontrado')
  return {
    botPaused: (await WahaChat.count({ where: { tenantId, chatId, botPaused: true } })) > 0,
    messages: rows.reverse().map((m) => ({
      id: String(m.id),
      direction: m.direction,
      sender: m.sender,
      text: m.text,
      status: m.status,
      handled: m.handledAt !== null,
      at: m.createdAt,
      // Lo que entendió la IA de un mensaje del cliente: intención, motivo si lo dejó para una persona y su borrador.
      ...(m.direction === 'in' ? { intent: m.intent, note: m.botNote, suggestion: m.suggestedReply } : {}),
    })),
    more: rows.length === CHAT_PAGE,
  }
}

/** Marca atendidos los mensajes de ese chat que el bot no respondió. */
async function markHandled(tenantId: Id, chatId: string, userId: Id): Promise<number> {
  const [count] = await WahaMessage.update(
    { handledAt: new Date(), handledBy: userId },
    { where: { ...(toAttendWhere(String(tenantId)) as object), chatId } },
  )
  return count
}

/**
 * Responde desde el panel por el número de la empresa. La persona toma la conversación: el bot
 * queda en pausa en ese chat y lo pendiente se marca atendido.
 */
export async function sendFromPanel(tenantId: Id, chatId: string, text: string, userId: Id): Promise<void> {
  const waha = config.waha
  const client = senderOverride ?? (waha?.api ? createWahaClient(waha.api) : null)
  if (!waha || !client) throw new HttpError(503, 'WhatsApp todavía no está configurado en el servidor.')
  const last = await WahaMessage.findOne({ where: { tenantId, chatId }, order: [['id', 'DESC']] })
  if (!last) throw new HttpError(404, 'Chat no encontrado')
  // El número tiene que seguir siendo de esta empresa (pudo desconectarse o desactivarse).
  const owner = await ownerOfSession(waha, last.session)
  if (!owner || String(owner.tenant.id) !== String(tenantId)) {
    throw new HttpError(409, 'El número de WhatsApp de su empresa no está conectado.')
  }
  const target = { session: last.session, chatId, text }
  let response: unknown
  try {
    response = await client.sendText(target)
  } catch {
    throw new HttpError(502, 'WhatsApp no aceptó el mensaje. Revise que el número siga conectado.')
  }
  await recordOutgoing({ tenantId, ...target }, 'person', userId, response)
  await setBotPaused(tenantId, chatId, true, userId)
  await markHandled(tenantId, chatId, userId)
}

/**
 * Mensaje que manda un agente por su horario (confirmación, recordatorio, seguimiento) en un chat que el
 * cliente ya abrió. Sale como «bot»: no pausa al bot ni da el chat por atendido.
 */
export async function sendFromAgent(tenantId: Id, chatId: string, text: string): Promise<void> {
  const waha = config.waha
  const client = senderOverride ?? (waha?.api ? createWahaClient(waha.api) : null)
  if (!waha || !client) throw new HttpError(503, 'WhatsApp todavía no está configurado en el servidor.')
  const last = await WahaMessage.findOne({ where: { tenantId, chatId }, order: [['id', 'DESC']] })
  if (!last) throw new HttpError(404, 'Chat no encontrado')
  const owner = await ownerOfSession(waha, last.session)
  if (!owner || String(owner.tenant.id) !== String(tenantId)) throw new HttpError(409, 'El número de WhatsApp de su empresa no está conectado.')
  const target = { session: last.session, chatId, text }
  let response: unknown
  try {
    response = await client.sendText(target)
  } catch {
    throw new HttpError(502, 'WhatsApp no aceptó el mensaje.')
  }
  await recordOutgoing({ tenantId, ...target }, 'bot', null, response)
}

/** Pausar o reanudar el bot en un chat, o marcarlo atendido. */
export async function updateChat(tenantId: Id, chatId: string, userId: Id, changes: { botPaused?: boolean; handled?: boolean }) {
  if (!(await WahaMessage.count({ where: { tenantId, chatId } }))) throw new HttpError(404, 'Chat no encontrado')
  if (changes.botPaused !== undefined) await setBotPaused(tenantId, chatId, changes.botPaused, userId)
  const handled = changes.handled ? await markHandled(tenantId, chatId, userId) : 0
  return { handled }
}
