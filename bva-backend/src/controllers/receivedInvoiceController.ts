import type { Request, Response } from 'express'
import { ReceivedInvoice, SuperAdmin } from '../models/index.js'
import { HttpError } from '../utils/httpError.js'
import { auditedWrite, paged } from '../utils/tenantData.js'
import { validated, validatedQuery } from '../middlewares/validateRequest.js'
import type { invoiceReviewSchema, receivedInvoiceListSchema } from '../validators/invoices.js'

const include = [{ model: SuperAdmin, as: 'reviewer', attributes: ['fullName'] }]

function invoiceView(invoice: ReceivedInvoice, withText = false) {
  const reviewer = (invoice as unknown as { reviewer?: { fullName: string } | null }).reviewer
  return {
    id: invoice.id,
    format: invoice.format,
    issuer: invoice.issuer,
    taxId: invoice.taxId,
    number: invoice.number,
    issuedAt: invoice.issuedAt,
    total: invoice.total,
    currency: invoice.currency,
    status: invoice.status,
    receivedAt: invoice.receivedAt,
    reviewer: reviewer?.fullName ?? null,
    reviewedAt: invoice.reviewedAt,
    // El texto de un PDF puede ser largo: solo va en el detalle.
    ...(withText ? { text: invoice.text } : { hasText: invoice.text !== null }),
  }
}

/** GET /api/platform/invoices?status=pending&page= — facturas del buzón de BVA, las más nuevas primero. */
export async function listReceivedInvoices(_req: Request, res: Response): Promise<void> {
  const { limit, offset, page, status } = validatedQuery<typeof receivedInvoiceListSchema>(res)
  const { rows, count } = await ReceivedInvoice.findAndCountAll({
    where: status ? { status } : {},
    include,
    order: [['id', 'DESC']],
    limit,
    offset,
  })
  res.json(paged(rows.map((row) => invoiceView(row)), count, page, limit))
}

/** GET /api/platform/invoices/:id — detalle, con el texto del PDF (el id ya lo revisó validateIds). */
export async function getReceivedInvoice(req: Request, res: Response): Promise<void> {
  const invoice = await ReceivedInvoice.findByPk(String(req.params.id), { include })
  if (!invoice) throw new HttpError(404, 'Factura no encontrada')
  res.json({ invoice: invoiceView(invoice, true) })
}

/** PATCH /api/platform/invoices/:id { status: 'reviewed' | 'discarded' | 'pending' } */
export async function reviewReceivedInvoice(req: Request, res: Response): Promise<void> {
  const { status } = validated<typeof invoiceReviewSchema>(res)
  const invoice = await ReceivedInvoice.findByPk(String(req.params.id))
  if (!invoice) throw new HttpError(404, 'Factura no encontrada')
  const reviewed = status !== 'pending'
  await auditedWrite(req, async (transaction) => {
    await invoice.update(
      { status, reviewedBy: reviewed ? req.user!.id : null, reviewedAt: reviewed ? new Date() : null },
      { transaction },
    )
    return {
      result: invoice,
      entry: { action: 'platform.invoice.review', entityType: 'received_invoice', entityId: invoice.id, metadata: { status } },
    }
  })
  await invoice.reload({ include })
  res.json({ invoice: invoiceView(invoice) })
}
