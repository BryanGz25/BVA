import type { Request, Response } from 'express'
import { Op, type WhereOptions } from 'sequelize'
import { Campaign, CAMPAIGN_KINDS, CAMPAIGN_STATUSES } from '../models/platform.js'
import { Tenant } from '../models/index.js'
import { audited } from '../utils/audit.js'
import { HttpError } from '../utils/httpError.js'
import { toHttpError } from '../utils/dbErrors.js'
import { withTenantNames } from '../utils/names.js'
import { bodyOf, dateValue, idParam, integer, oneOf, optionalText, optionalUrl, pageParams, queryText, text } from '../utils/validate.js'

type CampaignInput = Partial<
  Pick<Campaign, 'tenantId' | 'kind' | 'title' | 'description' | 'discountPercent' | 'imageUrl' | 'ctaLabel' | 'ctaUrl' | 'startsAt' | 'endsAt' | 'status'>
>

/** Valida solo las claves conocidas. En la creación son obligatorios el tipo, el título y las fechas. */
async function parseCampaign(body: Record<string, unknown>, creating: boolean): Promise<CampaignInput> {
  const out: CampaignInput = {}
  if (creating || body.kind !== undefined) out.kind = oneOf(body.kind, CAMPAIGN_KINDS, 'Tipo')
  if (creating || body.title !== undefined) out.title = text(body.title, 'Título', 150)
  if (body.description !== undefined) out.description = optionalText(body.description, 'Descripción', 1000) ?? null
  if (body.discountPercent !== undefined) {
    out.discountPercent = body.discountPercent === null ? null : integer(body.discountPercent, 'Descuento', 1, 100)
  }
  if (body.imageUrl !== undefined) out.imageUrl = optionalUrl(body.imageUrl, 'Imagen', { httpsOnly: true }) ?? null
  if (body.ctaLabel !== undefined) out.ctaLabel = optionalText(body.ctaLabel, 'Texto del botón', 60) ?? null
  // Solo http(s): una dirección "javascript:" en el botón sería XSS en la página del cliente.
  if (body.ctaUrl !== undefined) out.ctaUrl = optionalUrl(body.ctaUrl, 'Enlace del botón') ?? null
  if (creating || body.startsAt !== undefined) out.startsAt = dateValue(body.startsAt, 'Inicio')
  if (creating || body.endsAt !== undefined) out.endsAt = dateValue(body.endsAt, 'Fin')
  if (body.status !== undefined) out.status = oneOf(body.status, CAMPAIGN_STATUSES, 'Estado')
  if (body.tenantId !== undefined) {
    if (body.tenantId === null) out.tenantId = null
    else {
      const tenantId = idParam(String(body.tenantId), 'Empresa')
      if (!(await Tenant.findByPk(tenantId))) throw new HttpError(404, 'Empresa no encontrada')
      out.tenantId = tenantId
    }
  }
  return out
}

async function findCampaign(idValue: unknown): Promise<Campaign> {
  const campaign = await Campaign.findByPk(idParam(idValue, 'Campaña'))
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
export async function listCampaigns(req: Request, res: Response): Promise<void> {
  const { limit, offset, page } = pageParams(req.query)
  const kind = queryText(req.query.kind, 12)
  const status = queryText(req.query.status, 12)
  const tenantId = queryText(req.query.tenantId, 18)
  const where: WhereOptions = {
    ...(kind ? { kind: oneOf(kind, CAMPAIGN_KINDS, 'Tipo') } : {}),
    ...(status ? { status: oneOf(status, CAMPAIGN_STATUSES, 'Estado') } : {}),
    ...(tenantId ? { [Op.or]: [{ tenantId: idParam(tenantId, 'Empresa') }, { tenantId: null }] } : {}),
  }
  const { rows, count } = await Campaign.findAndCountAll({ where, limit, offset, order: [['id', 'DESC']] })
  res.json({ items: await withTenantNames(rows), total: count, page, limit })
}

/** POST /api/admin/campaigns */
export async function createCampaign(req: Request, res: Response): Promise<void> {
  const input = await parseCampaign(bodyOf(req), true)
  try {
    const campaign = await audited(req, async (transaction) => {
      const created = await Campaign.create({ ...(input as Required<Pick<CampaignInput, 'kind' | 'title' | 'startsAt' | 'endsAt'>>), createdBy: req.user!.id }, { transaction })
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
  const input = await parseCampaign(bodyOf(req), false)
  if (Object.keys(input).length === 0) throw new HttpError(400, 'No hay cambios que guardar')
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
