import type { Request, Response } from 'express'
import { Tenant } from '../models/index.js'
import { audited } from '../utils/audit.js'
import { companyUser } from '../utils/companyUser.js'
import { HttpError } from '../utils/httpError.js'
import { defined, validated } from '../middlewares/validateRequest.js'
import type { brandingSchema } from '../validators/branding.js'

/**
 * PATCH /api/tenant/branding { primaryColor?, logoUrl?, decor? } — dueño o administrador cambian la
 * marca de su propia empresa y la decoración de temporada de su página. El logo es https (vacío = sin logo).
 */
export async function updateBranding(req: Request, res: Response): Promise<void> {
  const user = companyUser(req)
  const changes = defined(validated<typeof brandingSchema>(res))
  const tenant = await Tenant.findByPk(user.tenantId)
  if (!tenant) throw new HttpError(404, 'Empresa no encontrada')
  const before = { primaryColor: tenant.primaryColor, logoUrl: tenant.logoUrl ?? null, decor: tenant.decor }
  await audited(req, async (transaction) => {
    await tenant.update(changes, { transaction })
    return { result: null, entry: { action: 'tenant.branding.update', tenantId: tenant.id, entityType: 'tenant', entityId: tenant.id, metadata: { before, changes } } }
  })
  res.json({ branding: { primaryColor: tenant.primaryColor, logoUrl: tenant.logoUrl ?? null, decor: tenant.decor } })
}
