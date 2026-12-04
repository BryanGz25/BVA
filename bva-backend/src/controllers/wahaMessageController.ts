import type { Request, Response } from 'express'
import { Op, type WhereOptions } from 'sequelize'
import { User } from '../models/index.js'
import { WAHA_UNANSWERED, WahaMessage } from '../models/waha.js'
import { findOwned } from '../services/ownedRecords.js'
import { auditedWrite, entry, paged, tenantActor } from '../utils/tenantData.js'
import { validated, validatedQuery } from '../middlewares/validateRequest.js'
import type { WahaInboxView, wahaHandledSchema, wahaMessageListSchema } from '../validators/whatsapp.js'

const include = [{ model: User, as: 'handler', attributes: ['fullName'] }]

/** Mensajes que el bot no respondió y nadie marcó atendidos todavía. */
export const toAttendWhere = (tenantId: string): WhereOptions => ({
  tenantId,
  status: { [Op.in]: [...WAHA_UNANSWERED] },
  handledAt: null,
})

function whereFor(tenantId: string, view: WahaInboxView): WhereOptions {
  if (view === 'attend') return toAttendWhere(tenantId)
  if (view === 'handled') return { tenantId, handledAt: { [Op.ne]: null } }
  return { tenantId }
}

/** Lo que ve la empresa: sin la sesión ni el id interno de WAHA. */
function messageView(message: WahaMessage) {
  const handler = (message as unknown as { handler?: { fullName: string } | null }).handler
  return {
    id: String(message.id),
    chatId: message.chatId,
    text: message.text,
    status: message.status,
    answered: !WAHA_UNANSWERED.includes(message.status),
    handledAt: message.handledAt ?? null,
    handledBy: handler?.fullName ?? null,
    receivedAt: message.createdAt,
  }
}

/** GET /api/waha/messages?view=attend|handled|all&page= — bandeja de WhatsApp, lo más nuevo primero. */
export async function listMessages(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const { view, page, limit, offset } = validatedQuery<typeof wahaMessageListSchema>(res)
  const [{ rows, count }, toAttend] = await Promise.all([
    WahaMessage.findAndCountAll({ where: whereFor(actor.tenantId, view), include, order: [['id', 'DESC']], limit, offset }),
    WahaMessage.count({ where: toAttendWhere(actor.tenantId) }),
  ])
  res.json({ ...paged(rows.map(messageView), count, page, limit), toAttend })
}

/**
 * PATCH /api/waha/messages/:id { handled } — marca (o desmarca) que una persona ya respondió.
 * No cambia el estado del bot. Un mensaje que el bot sí respondió no necesita marcarse.
 */
export async function setHandled(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const { handled } = validated<typeof wahaHandledSchema>(res)
  const message = await findOwned(WahaMessage, actor.tenantId, req.params.id, 'Mensaje')
  await auditedWrite(req, async (transaction) => {
    await message.update(
      handled ? { handledAt: new Date(), handledBy: actor.userId } : { handledAt: null, handledBy: null },
      { transaction },
    )
    return { result: message, entry: entry(actor, handled ? 'waha_message.handle' : 'waha_message.reopen', 'waha_message', message.id) }
  })
  await message.reload({ include })
  res.json({ message: messageView(message) })
}
