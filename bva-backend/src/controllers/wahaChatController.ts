import type { Request, Response } from 'express'
import { chatMessages, listChats, sendFromPanel, updateChat } from '../services/wahaChats.js'
import { audited } from '../utils/audit.js'
import { entry, tenantActor } from '../utils/tenantData.js'
import { defined, validated, validatedQuery } from '../middlewares/validateRequest.js'
import { chatIdParam, type wahaChatPageSchema, type wahaChatSchema, type wahaReplySchema } from '../validators/whatsapp.js'

/*
 * Vista de chats de WhatsApp en el panel (dueño, administrador y colaborador). Los números y
 * textos son datos personales: el auditor (viewer) no entra, y la bitácora no guarda el texto.
 */

const chatOf = (req: Request) => chatIdParam(req.params.chatId)

/** GET /api/waha/chats — conversaciones, la más reciente primero. */
export async function getChats(req: Request, res: Response): Promise<void> {
  res.json({ chats: await listChats(tenantActor(req).tenantId) })
}

/** GET /api/waha/chats/:chatId/messages?before= */
export async function getChatMessages(req: Request, res: Response): Promise<void> {
  const { before } = validatedQuery<typeof wahaChatPageSchema>(res)
  res.json(await chatMessages(tenantActor(req).tenantId, chatOf(req), before))
}

/** POST /api/waha/chats/:chatId/messages { text } */
export async function postChatMessage(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const chatId = chatOf(req)
  const { text } = validated<typeof wahaReplySchema>(res)
  await sendFromPanel(actor.tenantId, chatId, text, actor.userId)
  await audited(req, async () => ({ result: null, entry: entry(actor, 'whatsapp.reply', 'waha_chat', actor.tenantId, { length: text.length }) }))
  res.status(201).json(await chatMessages(actor.tenantId, chatId))
}

/** PATCH /api/waha/chats/:chatId { botPaused?, handled? } */
export async function patchChat(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const chatId = chatOf(req)
  const changes = defined(validated<typeof wahaChatSchema>(res))
  const result = await updateChat(actor.tenantId, chatId, actor.userId, changes)
  await audited(req, async () => ({ result: null, entry: entry(actor, 'whatsapp.chat', 'waha_chat', actor.tenantId, { ...changes, handled: result.handled }) }))
  res.json(await chatMessages(actor.tenantId, chatId))
}
