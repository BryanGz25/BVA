import type { Request, Response } from 'express'
import { EmailBroadcast } from '../models/index.js'
import { validated, validatedQuery } from '../middlewares/validateRequest.js'
import { MAX_RECIPIENTS, deliverBroadcast, resolveRecipients, sendableRecipients } from '../services/broadcastMail.js'
import { audited } from '../utils/audit.js'
import type { broadcastPreviewSchema, broadcastSchema } from '../validators/analytics.js'
import type { pageSchema } from '../validators/common.js'

/** Pausa entre correos; las pruebas la ponen en 0. */
let pauseMs: number | undefined
export const setBroadcastPause = (ms: number | undefined) => {
  pauseMs = ms
}

/** POST /api/admin/emails/preview — cuántas empresas y personas recibirían el correo, con una muestra. */
export async function previewBroadcast(_req: Request, res: Response): Promise<void> {
  const { audience, purpose } = validated<typeof broadcastPreviewSchema>(res)
  const { tenants, recipients } = await resolveRecipients(audience, purpose)
  res.json({ tenants, recipients: recipients.length, max: MAX_RECIPIENTS, sample: recipients.slice(0, 8) })
}

/**
 * POST /api/admin/emails — envía el correo a las personas filtradas. Responde enseguida (202) y
 * envía por detrás; el avance se ve en el historial. Queda en la bitácora.
 */
export async function sendBroadcast(req: Request, res: Response): Promise<void> {
  const { audience, purpose, subject, body } = validated<typeof broadcastSchema>(res)
  const recipients = await sendableRecipients(audience, purpose)

  const broadcast = await audited(req, async (transaction) => {
    const created = await EmailBroadcast.create(
      { subject, body, purpose, filters: audience, recipients: recipients.length, createdBy: req.user!.id },
      { transaction },
    )
    return {
      result: created,
      entry: { action: 'email.broadcast', entityType: 'email_broadcast', entityId: created.id, metadata: { purpose, recipients: recipients.length, filters: audience } },
    }
  })
  void deliverBroadcast(broadcast, recipients, pauseMs)
  res.status(202).json({ broadcast })
}

/** GET /api/admin/emails?page= — correos enviados, del más reciente al más viejo. */
export async function listBroadcasts(_req: Request, res: Response): Promise<void> {
  const { limit, offset, page } = validatedQuery<typeof pageSchema>(res)
  const { rows, count } = await EmailBroadcast.findAndCountAll({ order: [['id', 'DESC']], limit, offset })
  res.json({ items: rows, total: count, page, limit })
}
