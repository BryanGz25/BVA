import type { Request, Response } from 'express'
import { LEGAL_DOCUMENT_KEYS, LegalDocument } from '../models/platformContent.js'
import { HttpError } from '../utils/httpError.js'
import { auditedWrite } from '../utils/tenantData.js'
import { validated, validatedParams } from '../middlewares/validateRequest.js'
import type { legalDocumentParams, legalVersionSchema } from '../validators/legal.js'

const legalView = (row: LegalDocument) => ({
  document: row.document, version: row.version, title: row.title, body: row.body, publishedAt: row.createdAt,
})

/** GET /api/public/legal/:documento — versión vigente de terminos, privacidad o cookies. */
export async function getPublicLegal(req: Request, res: Response): Promise<void> {
  const key = LEGAL_DOCUMENT_KEYS.find((item) => item === req.params.documento)
  const row = key ? await LegalDocument.latest(key) : null
  if (!row) throw new HttpError(404, 'Documento no publicado')
  res.set('Cache-Control', 'public, max-age=300')
  res.json(legalView(row))
}

/** GET /api/admin/legal — historial de versiones publicadas (sin el texto). */
export async function listLegal(_req: Request, res: Response): Promise<void> {
  const rows = await LegalDocument.findAll({ attributes: { exclude: ['body'] }, order: [['id', 'DESC']], limit: 100 })
  res.json({ items: rows.map((r) => ({ document: r.document, version: r.version, title: r.title, publishedAt: r.createdAt })) })
}

/**
 * PUT /api/admin/legal/:documento  { version, title, body } — publica una versión nueva (texto
 * plano). Las versiones anteriores no se editan ni se borran.
 */
export async function publishLegal(req: Request, res: Response): Promise<void> {
  const { documento: document } = validatedParams<typeof legalDocumentParams>(res)
  const { version, title, body: content } = validated<typeof legalVersionSchema>(res)
  const row = await auditedWrite(
    req,
    async (transaction) => {
      const created = await LegalDocument.create({ document, version, title, body: content, publishedBy: req.user!.id }, { transaction })
      return { result: created, entry: { action: 'legal.publish', entityType: 'legal_document', entityId: created.id, metadata: { document, version } } }
    },
    'Esa versión ya está publicada',
  )
  res.status(201).json(legalView(row))
}
