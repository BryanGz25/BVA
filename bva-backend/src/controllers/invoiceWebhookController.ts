import { timingSafeEqual } from 'node:crypto'
import type { Request, Response } from 'express'
import { AuditLog } from '../models/security.js'
import { signAutomationPayload } from '../utils/automation.js'
import { HttpError } from '../utils/httpError.js'

/** Entrada de documentos extraídos por n8n; no crea cobros ni archivos ficticios. */
export function invoiceWebhook(secret: string) {
  return async (req: Request, res: Response): Promise<void> => {
    const timestamp = req.get('X-BVA-Timestamp') ?? ''
    const signature = req.get('X-BVA-Signature') ?? ''
    if (!/^\d{9,12}$/.test(timestamp) || Math.abs(Date.now() / 1000 - Number(timestamp)) > 300 ||
        !/^sha256=[a-f0-9]{64}$/.test(signature) || !Buffer.isBuffer(req.body)) {
      throw new HttpError(401, 'Firma ausente o vencida')
    }
    const raw = req.body.toString('utf8')
    const expected = signAutomationPayload(secret, timestamp, raw)
    if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) throw new HttpError(401, 'Firma inválida')
    let payload: Record<string, unknown>
    try { payload = JSON.parse(raw) as Record<string, unknown> } catch { throw new HttpError(400, 'JSON inválido') }
    const invalid = () => { throw new HttpError(400, 'Datos de factura inválidos') }
    if (!payload || Array.isArray(payload) || typeof payload !== 'object') invalid()
    const bounded = (value: unknown, max: number) => typeof value === 'string' && value.trim().length > 0 && value.length <= max
    if (!bounded(payload.id, 64) || payload.event !== 'invoice.received' || !bounded(payload.at, 40) ||
        !Number.isFinite(Date.parse(String(payload.at)))) invalid()
    const data = payload.data as Record<string, unknown> | null
    if (!data || Array.isArray(data) || typeof data !== 'object' || !['xml', 'pdf'].includes(String(data.format))) invalid()
    const d = data!
    for (const [key, max] of [['issuer', 200], ['taxId', 20], ['number', 50], ['date', 40], ['currency', 3]] as const) {
      if (!(d.format === 'pdf' && d[key] === null) && !bounded(d[key], max)) invalid()
    }
    if (d.total !== null || d.format !== 'pdf') {
      if (typeof d.total !== 'string' || !/^\d{1,15}(\.\d{1,5})?$/.test(d.total)) invalid()
    }
    if (d.currency !== null && !/^[A-Z]{3}$/.test(String(d.currency))) invalid()
    if (d.date !== null && !Number.isFinite(Date.parse(String(d.date)))) invalid()
    if (d.format === 'pdf' && !bounded(d.text, 50_000)) invalid()
    // StoredFile exige usuario, empresa y contenido original. Solo se conserva el evento en la bitácora.
    await AuditLog.record(
      { actorKind: 'system', actorId: null, actorLabel: 'n8n', ip: req.ip ?? null, userAgent: null },
      { action: 'invoice.received', entityType: 'invoice', metadata: {
        eventId: payload.id, at: payload.at, format: d.format, issuer: d.issuer, taxId: d.taxId,
        number: d.number, date: d.date, total: d.total, currency: d.currency,
        ...(d.format === 'pdf' ? { text: d.text } : {}),
      } },
    )
    res.status(202).json({ ok: true })
  }
}
