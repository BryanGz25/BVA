import type { Request, Response } from 'express'
import { UniqueConstraintError } from 'sequelize'
import { AuditLog, ReceivedInvoice } from '../models/index.js'
import { validated } from '../middlewares/validateRequest.js'
import type { invoiceEventSchema } from '../validators/invoices.js'

/**
 * POST /api/webhooks/n8n/facturas — facturas que n8n extrajo del buzón de BVA. Firma y datos ya
 * vienen revisados (verifyAutomationSignature + validateBody). Se guardan en received_invoices para
 * revisarlas desde /admin; no crea cobros ni archivos ficticios.
 *
 * El id del aviso es único: si n8n repite el envío, no se crea otra fila ni otra entrada en la
 * bitácora, y la bitácora registra el hecho, no el contenido (los datos viven en la tabla).
 */
export async function invoiceWebhook(req: Request, res: Response): Promise<void> {
  const { id: eventId, at, data } = validated<typeof invoiceEventSchema>(res)
  const store = () => ReceivedInvoice.sequelize!.transaction(async (transaction) => {
    const [invoice, isNew] = await ReceivedInvoice.findOrCreate({
      where: { eventId },
      defaults: {
        eventId,
        format: data.format,
        issuer: data.issuer, taxId: data.taxId, number: data.number, issuedAt: data.date,
        total: data.total, currency: data.currency,
        text: data.format === 'pdf' ? data.text ?? null : null,
        receivedAt: new Date(at),
      },
      transaction,
    })
    if (isNew) {
      await AuditLog.record(
        { actorKind: 'system', actorId: null, actorLabel: 'n8n', ip: req.ip ?? null, userAgent: null },
        { action: 'invoice.received', entityType: 'received_invoice', entityId: invoice.id, metadata: { eventId, format: data.format } },
        transaction,
      )
    }
    return isNew
  })
  // Dos envíos iguales a la vez: el segundo choca con el índice único y cuenta como repetido.
  const created = await store().catch((error: unknown) => {
    if (error instanceof UniqueConstraintError) return false
    throw error
  })
  res.status(202).json({ ok: true, duplicate: !created })
}
