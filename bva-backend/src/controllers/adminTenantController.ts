import type { Request, Response } from 'express'
import { Op } from 'sequelize'
import { MODULE_CATALOG } from '../config/modules.js'
import { Tenant, User } from '../models/index.js'
import { TenantModule } from '../models/platform.js'
import { Session } from '../models/security.js'
import { billingSummaries } from '../services/billingService.js'
import { audited } from '../utils/audit.js'
import { HttpError } from '../utils/httpError.js'
import { escapeLike } from '../utils/sanitize.js'
import { toHttpError } from '../utils/dbErrors.js'
import { assertSlugAllowed } from '../services/platformTenant.js'
import { defined, validated, validatedQuery } from '../middlewares/validateRequest.js'
import type { newTenantSchema, tenantChangesSchema, tenantListSchema, tenantModulesSchema } from '../validators/tenants.js'

const tenantView = (tenant: Tenant) => ({
  id: tenant.id,
  slug: tenant.slug,
  name: tenant.name,
  industry: tenant.industry,
  primaryColor: tenant.primaryColor,
  logoUrl: tenant.logoUrl,
  country: tenant.country,
  status: tenant.status,
  createdAt: tenant.createdAt,
})

const TENANT_LABELS = { slug: 'El identificador', name: 'El nombre', primaryColor: 'El color', logoUrl: 'El logo', email: 'El correo del dueño' } as const

async function findTenant(id: unknown): Promise<Tenant> {
  const tenant = await Tenant.findByPk(String(id))
  if (!tenant) throw new HttpError(404, 'Empresa no encontrada')
  return tenant
}

/** GET /api/admin/tenants?q=&status=&page= */
export async function listTenants(_req: Request, res: Response): Promise<void> {
  const { limit, offset, page, q, status } = validatedQuery<typeof tenantListSchema>(res)
  const where = {
    ...(status ? { status } : {}),
    ...(q ? { [Op.or]: [{ name: { [Op.like]: `%${escapeLike(q)}%` } }, { slug: { [Op.like]: `%${escapeLike(q)}%` } }] } : {}),
  }
  const { rows, count } = await Tenant.findAndCountAll({ where, limit, offset, order: [['createdAt', 'DESC']] })
  const billing = await billingSummaries(rows.map((t) => t.id))
  res.json({ items: rows.map((t) => ({ ...tenantView(t), ...billing(t.id) })), total: count, page, limit })
}

/** GET /api/admin/tenants/:id — la empresa con sus módulos. */
export async function getTenant(req: Request, res: Response): Promise<void> {
  const tenant = await findTenant(req.params.id)
  const billing = await billingSummaries([tenant.id])
  res.json({ tenant: { ...tenantView(tenant), ...billing(tenant.id) }, modules: await TenantModule.enabledKeys(tenant.id) })
}

/**
 * POST /api/admin/tenants  { slug, name, industry?, primaryColor?, logoUrl?, owner?: { email, fullName, password } }
 * Crea la empresa (sin módulos: todo nace apagado) y, si se indica, a su dueño con contraseña bcrypt.
 */
export async function createTenant(req: Request, res: Response): Promise<void> {
  const { slug, name, industry, primaryColor, logoUrl, owner } = validated<typeof newTenantSchema>(res)
  assertSlugAllowed(slug)
  const ownerEmail = owner?.email ?? null

  try {
    const tenant = await audited(req, async (transaction) => {
      const created = await Tenant.create({ slug, name, industry, primaryColor, logoUrl }, { transaction })
      if (owner) {
        const passwordHash = await User.hashPassword(owner.password)
        await User.create(
          { tenantId: created.id, email: owner.email, passwordHash, fullName: owner.fullName, role: 'owner', status: 'active' },
          { transaction },
        )
      }
      return { result: created, entry: { action: 'tenant.create', tenantId: created.id, entityType: 'tenant', entityId: created.id, metadata: { slug, name, industry, owner: ownerEmail } } }
    })
    res.status(201).json({ tenant: tenantView(tenant) })
  } catch (error) {
    if ((error as { name?: string }).name === 'SequelizeUniqueConstraintError') {
      throw new HttpError(409, 'Ya existe una empresa con ese identificador')
    }
    toHttpError(error, TENANT_LABELS)
  }
}

/** PATCH /api/admin/tenants/:id  { slug?, name?, industry?, primaryColor?, logoUrl?, status? } */
export async function updateTenant(req: Request, res: Response): Promise<void> {
  const tenant = await findTenant(req.params.id)
  const { slug, ...rest } = validated<typeof tenantChangesSchema>(res)
  if (slug !== undefined) assertSlugAllowed(slug, tenant.slug)
  const changes = defined({ ...rest, slug: slug === tenant.slug ? undefined : slug })

  const before = tenantView(tenant)
  try {
    const updated = await audited(req, async (transaction) => {
      await tenant.update(changes, { transaction })
      // Una empresa suspendida o cancelada pierde sus sesiones de inmediato: un solo UPDATE, en la
      // misma transacción (si algo falla, ni cambia el estado ni se cierran sesiones).
      if (changes.status === 'suspended' || changes.status === 'cancelled') {
        await Session.revokeAllForTenant(tenant.id, 'tenant_status', { transaction })
      }
      return {
        result: tenant,
        entry: { action: 'tenant.update', tenantId: tenant.id, entityType: 'tenant', entityId: tenant.id, metadata: { before, changes } },
      }
    })
    res.json({ tenant: tenantView(updated) })
  } catch (error) {
    if ((error as { name?: string }).name === 'SequelizeUniqueConstraintError') {
      throw new HttpError(409, 'Ya existe una empresa con ese identificador')
    }
    toHttpError(error, TENANT_LABELS)
  }
}

/** GET /api/admin/modules — catálogo de módulos que se pueden habilitar. */
export function moduleCatalog(_req: Request, res: Response): void {
  res.json({ modules: MODULE_CATALOG })
}

/**
 * PUT /api/admin/tenants/:id/modules  { modules: { crm: true, appointments: false, … } }
 * Los checks del panel: enciende o apaga cada módulo de esa empresa. Lo que no se menciona no cambia.
 */
export async function setTenantModules(req: Request, res: Response): Promise<void> {
  const tenant = await findTenant(req.params.id)
  const { modules: wanted } = validated<typeof tenantModulesSchema>(res)

  const modules = await audited(req, async (transaction) => {
    const before = await TenantModule.enabledKeys(tenant.id, transaction)
    for (const [key, value] of wanted) {
      const row = await TenantModule.findOne({ where: { tenantId: tenant.id, moduleKey: key }, transaction })
      if (row) await row.update({ enabled: value, updatedBy: req.user!.id }, { transaction })
      else await TenantModule.create({ tenantId: tenant.id, moduleKey: key, enabled: value, updatedBy: req.user!.id }, { transaction })
    }
    const after = await TenantModule.enabledKeys(tenant.id, transaction)
    return {
      result: after,
      entry: { action: 'tenant.modules.update', tenantId: tenant.id, entityType: 'tenant', entityId: tenant.id, metadata: { before, after } },
    }
  })
  res.json({ modules })
}
