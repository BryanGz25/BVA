import type { Request, Response } from 'express'
import { Consent } from '../models/account.js'

/** GET /api/admin/consents/summary — cifras agregadas de consentimientos, sin datos de nadie. */
export async function consentSummary(_req: Request, res: Response): Promise<void> {
  const rows = (await Consent.count({ group: ['document', 'accepted'] })) as unknown as { document: string; accepted: boolean | number; count: number }[]
  res.json({ items: rows.map((r) => ({ document: r.document, accepted: Boolean(r.accepted), total: Number(r.count) })) })
}
