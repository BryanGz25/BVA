import type { Request, Response } from 'express'
import { Tenant } from '../models/index.js'
import { audited } from '../utils/audit.js'
import { companyUser } from '../utils/companyUser.js'
import { HttpError } from '../utils/httpError.js'
import { bodyOf, optionalUrl, text } from '../utils/validate.js'

/**
 * PATCH /api/tenant/branding { primaryColor?, logoUrl? } — dueño o administrador cambian la marca
 * de su propia empresa. El logo es una dirección https (vacío = sin logo).
 */
export async function updateBranding(req: Request, res: Response): Promise<void> {
  const user = companyUser(req)
  const body = bodyOf(req)
  const changes: Partial<Pick<Tenant, 'primaryColor' | 'logoUrl'>> = {}
  if (body.primaryColor !== undefined) {
    const color = text(body.primaryColor, 'Color', 7)
    if (!/^#[0-9A-Fa-f]{6}$/.test(color)) throw new HttpError(400, 'Color: use el formato #RRGGBB')
    changes.primaryColor = color
  }
  if (body.logoUrl !== undefined) changes.logoUrl = optionalUrl(body.logoUrl, 'Logo', { httpsOnly: true }) ?? null
  if (Object.keys(changes).length === 0) throw new HttpError(400, 'No hay cambios que guardar')
  const tenant = await Tenant.findByPk(user.tenantId)
  if (!tenant) throw new HttpError(404, 'Empresa no encontrada')
  const before = { primaryColor: tenant.primaryColor, logoUrl: tenant.logoUrl ?? null }
  await audited(req, async (transaction) => {
    await tenant.update(changes, { transaction })
    return { result: null, entry: { action: 'tenant.branding.update', tenantId: tenant.id, entityType: 'tenant', entityId: tenant.id, metadata: { before, changes } } }
  })
  res.json({ branding: { primaryColor: tenant.primaryColor, logoUrl: tenant.logoUrl ?? null } })
}
