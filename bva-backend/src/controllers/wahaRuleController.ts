import type { Request, Response } from 'express'
import { WahaRule } from '../models/waha.js'
import { findOwned } from '../services/ownedRecords.js'
import { auditedWrite, entry, tenantActor, listParams, paged } from '../utils/tenantData.js'
import { bodyOf, text } from '../utils/validate.js'

export async function listRules(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const p = listParams(req)
  const { rows, count } = await WahaRule.findAndCountAll({ where: { tenantId: actor.tenantId }, order: [['id', 'ASC']], limit: p.limit, offset: p.offset })
  res.json(paged(rows, count, p.page, p.limit))
}

export async function saveRule(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const body = bodyOf(req)
  const data = { contains: text(body.contains, 'Palabra o frase clave', 200), reply: text(body.reply, 'Respuesta fija', 1200) }
  const existing = req.params.id ? await findOwned(WahaRule, actor.tenantId, req.params.id, 'Regla') : null
  const row = await auditedWrite(req, async (transaction) => {
    const result = existing ? await existing.update(data, { transaction }) : await WahaRule.create({ ...data, tenantId: actor.tenantId }, { transaction })
    return { result, entry: entry(actor, existing ? 'waha_rule.update' : 'waha_rule.create', 'waha_rule', result.id, { fields: Object.keys(data) }) }
  })
  res.status(existing ? 200 : 201).json({ rule: row })
}

export async function deleteRule(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const row = await findOwned(WahaRule, actor.tenantId, req.params.id, 'Regla')
  await auditedWrite(req, async (transaction) => {
    await row.destroy({ transaction })
    return { result: null, entry: entry(actor, 'waha_rule.delete', 'waha_rule', row.id, {}) }
  })
  res.status(204).end()
}
