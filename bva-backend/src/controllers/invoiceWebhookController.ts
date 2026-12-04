import type { Request, Response } from 'express'
import { AuditLog } from '../models/security.js'
import { validated } from '../middlewares/validateRequest.js'
import type { invoiceEventSchema } from '../validators/invoices.js'

/**
 * POST /api/webhooks/n8n/facturas — documentos extraídos por n8n. Firma y datos ya vienen
 * revisados (verifyAutomationSignature + validateBody). No crea cobros ni archivos ficticios:
 * StoredFile exige usuario, empresa y contenido original, así que solo se guarda el evento en la bitácora.
 */
export async function invoiceWebhook(req: Request, res: Response): Promise<void> {
  const { id, at, data } = validated<typeof invoiceEventSchema>(res)
  await AuditLog.record(
    { actorKind: 'system', actorId: null, actorLabel: 'n8n', ip: req.ip ?? null, userAgent: null },
    { action: 'invoice.received', entityType: 'invoice', metadata: {
      eventId: id, at, format: data.format, issuer: data.issuer, taxId: data.taxId,
      number: data.number, date: data.date, total: data.total, currency: data.currency,
      ...(data.format === 'pdf' ? { text: data.text } : {}),
    } },
  )
  res.status(202).json({ ok: true })
}
