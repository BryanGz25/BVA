import type { Request, Response } from 'express'
import { Op, type WhereOptions } from 'sequelize'
import { Campaign } from '../models/platform.js'
import { audited } from '../utils/audit.js'
import { HttpError } from '../utils/httpError.js'
import { toHttpError } from '../utils/dbErrors.js'
import { withTenantNames } from '../utils/names.js'
import { assertTenantExists } from '../services/platformTenant.js'
import { defined, validated, validatedQuery } from '../middlewares/validateRequest.js'
import type { campaignChangesSchema, campaignListSchema, newCampaignSchema } from '../validators/campaigns.js'

async function findCampaign(id: unknown): Promise<Campaign> {
  const campaign = await Campaign.findByPk(String(id))
  if (!campaign) throw new HttpError(404, 'Campaña no encontrada')
  return campaign
}

const CAMPAIGN_LABELS = {
  kind: 'Tipo',
  title: 'Título',
  description: 'Descripción',
  discountPercent: 'Descuento',
  imageUrl: 'Imagen',
  ctaLabel: 'Texto del botón',
  ctaUrl: 'Enlace del botón',
  startsAt: 'Inicio',
  endsAt: 'Fin',
  status: 'Estado',
  tenantId: 'Empresa',
} as const

/** Errores del ORM → mensajes en español (nunca el texto crudo de Sequelize). */
const toHttp = (error: unknown): never => toHttpError(error, CAMPAIGN_LABELS)

/** GET /api/admin/campaigns?kind=&status=&tenantId=&page= */
export async function listCampaigns(_req: Request, res: Response): Promise<void> {
  const { limit, offset, page, kind, status, tenantId } = validatedQuery<typeof campaignListSchema>(res)
  const where: WhereOptions = {
    ...(kind ? { kind } : {}),
    ...(status ? { status } : {}),
    ...(tenantId ? { [Op.or]: [{ tenantId }, { tenantId: null }] } : {}),
  }
  const { rows, count } = await Campaign.findAndCountAll({ where, limit, offset, order: [['id', 'DESC']] })
  res.json({ items: await withTenantNames(rows), total: count, page, limit })
}

/** POST /api/admin/campaigns */
export async function createCampaign(req: Request, res: Response): Promise<void> {
  const input = defined(validated<typeof newCampaignSchema>(res))
  await assertTenantExists(input.tenantId)
  try {
    const campaign = await audited(req, async (transaction) => {
      const created = await Campaign.create({ ...input, createdBy: req.user!.id }, { transaction })
      return { result: created, entry: { action: 'campaign.create', tenantId: created.tenantId, entityType: 'campaign', entityId: created.id, metadata: input } }
    })
    res.status(201).json({ campaign })
  } catch (error) {
    toHttp(error)
  }
}

/** PATCH /api/admin/campaigns/:id */
export async function updateCampaign(req: Request, res: Response): Promise<void> {
  const campaign = await findCampaign(req.params.id)
  const input = defined(validated<typeof campaignChangesSchema>(res))
  await assertTenantExists(input.tenantId)
  const before = campaign.toJSON()
  try {
    const updated = await audited(req, async (transaction) => {
      await campaign.update(input, { transaction })
      return { result: campaign, entry: { action: 'campaign.update', tenantId: campaign.tenantId, entityType: 'campaign', entityId: campaign.id, metadata: { before, changes: input } } }
    })
    res.json({ campaign: updated })
  } catch (error) {
    toHttp(error)
  }
}

/** DELETE /api/admin/campaigns/:id — se pausa en lugar de borrar, para conservar el historial. */
export async function pauseCampaign(req: Request, res: Response): Promise<void> {
  const campaign = await findCampaign(req.params.id)
  await audited(req, async (transaction) => {
    await campaign.update({ status: 'paused' }, { transaction })
    return { result: null, entry: { action: 'campaign.pause', tenantId: campaign.tenantId, entityType: 'campaign', entityId: campaign.id } }
  })
  res.status(204).end()
}
