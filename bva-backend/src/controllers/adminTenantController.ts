import type { Request, Response } from 'express'
import { Op } from 'sequelize'
import { MODULE_CATALOG, isModuleKey } from '../config/modules.js'
import { Tenant, User } from '../models/index.js'
import { TENANT_INDUSTRIES, TENANT_STATUSES } from '../models/Tenant.js'
import { TenantModule } from '../models/platform.js'
import { Session } from '../models/security.js'
import { billingSummaries } from '../services/billingService.js'
import { audited } from '../utils/audit.js'
import { HttpError } from '../utils/httpError.js'
import { escapeLike } from '../utils/sanitize.js'
import { toHttpError } from '../utils/dbErrors.js'
import { isReservedSlug } from '../services/platformTenant.js'
import { bodyOf, boolean, email, idParam, oneOf, optionalUrl, pageParams, queryText, text } from '../utils/validate.js'

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/
const COLOR = /^#[0-9A-Fa-f]{6}$/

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

/**
 * Identificador de una empresa: formato de URL y nunca uno reservado (el de BVA, admin, api, www…).
 * `current` permite que una empresa conserve el suyo aunque hoy esté reservado.
 */
function slugValue(value: unknown, current?: string): string {
  const slug = text(value, 'Identificador', 63)
  if (!SLUG.test(slug)) throw new HttpError(400, 'Identificador: use minúsculas, números y guiones')
  if (slug !== current && isReservedSlug(slug)) throw new HttpError(400, 'Ese identificador está reservado; elija otro')
  return slug
}

const TENANT_LABELS = { slug: 'El identificador', name: 'El nombre', primaryColor: 'El color', logoUrl: 'El logo', email: 'El correo del dueño' } as const

async function findTenant(idValue: unknown): Promise<Tenant> {
  const tenant = await Tenant.findByPk(idParam(idValue, 'Empresa'))
  if (!tenant) throw new HttpError(404, 'Empresa no encontrada')
  return tenant
}

/** GET /api/admin/tenants?q=&status=&page= */
export async function listTenants(req: Request, res: Response): Promise<void> {
  const { limit, offset, page } = pageParams(req.query)
  const q = queryText(req.query.q)
  const status = queryText(req.query.status)
  const where = {
    ...(status ? { status: oneOf(status, TENANT_STATUSES, 'Estado') } : {}),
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
  const body = bodyOf(req)
  const slug = slugValue(body.slug)
  const name = text(body.name, 'Nombre', 150)
  const industry = body.industry === undefined ? 'other' : oneOf(body.industry, TENANT_INDUSTRIES, 'Rubro')
  const primaryColor = body.primaryColor === undefined ? '#2F5BFF' : text(body.primaryColor, 'Color', 7)
  if (!COLOR.test(primaryColor)) throw new HttpError(400, 'Color: use el formato #RRGGBB')
  const logoUrl = optionalUrl(body.logoUrl, 'Logo', { httpsOnly: true }) ?? null

  const owner = body.owner && typeof body.owner === 'object' ? (body.owner as Record<string, unknown>) : null
  const ownerEmail = owner ? email(owner.email, 'Correo del dueño') : null
  const ownerName = owner ? text(owner.fullName, 'Nombre del dueño', 120) : null

  try {
    const tenant = await audited(req, async (transaction) => {
      const created = await Tenant.create({ slug, name, industry, primaryColor, logoUrl }, { transaction })
      if (owner && ownerEmail && ownerName) {
        const passwordHash = await User.hashPassword(owner.password)
        await User.create(
          { tenantId: created.id, email: ownerEmail, passwordHash, fullName: ownerName, role: 'owner', status: 'active' },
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
  const body = bodyOf(req)
  const changes: Partial<Pick<Tenant, 'slug' | 'name' | 'industry' | 'primaryColor' | 'logoUrl' | 'status'>> = {}
  if (body.slug !== undefined) {
    const slug = slugValue(body.slug, tenant.slug)
    if (slug !== tenant.slug) changes.slug = slug
  }
  if (body.name !== undefined) changes.name = text(body.name, 'Nombre', 150)
  if (body.industry !== undefined) changes.industry = oneOf(body.industry, TENANT_INDUSTRIES, 'Rubro')
  if (body.primaryColor !== undefined) {
    const color = text(body.primaryColor, 'Color', 7)
    if (!COLOR.test(color)) throw new HttpError(400, 'Color: use el formato #RRGGBB')
    changes.primaryColor = color
  }
  if (body.logoUrl !== undefined) changes.logoUrl = optionalUrl(body.logoUrl, 'Logo', { httpsOnly: true }) ?? null
  if (body.status !== undefined) changes.status = oneOf(body.status, TENANT_STATUSES, 'Estado')
  if (Object.keys(changes).length === 0) throw new HttpError(400, 'No hay cambios que guardar')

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
  const raw = bodyOf(req).modules
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new HttpError(400, 'Indique los módulos')
  const wanted = Object.entries(raw as Record<string, unknown>)
  if (wanted.length === 0 || wanted.length > MODULE_CATALOG.length) throw new HttpError(400, 'Indique los módulos')
  for (const [key, value] of wanted) {
    if (!isModuleKey(key)) throw new HttpError(400, `Módulo desconocido: ${key.slice(0, 40)}`)
    boolean(value, `Módulo ${key}`)
  }

  const modules = await audited(req, async (transaction) => {
    const before = await TenantModule.enabledKeys(tenant.id, transaction)
    for (const [key, value] of wanted) {
      const row = await TenantModule.findOne({ where: { tenantId: tenant.id, moduleKey: key }, transaction })
      if (row) await row.update({ enabled: value as boolean, updatedBy: req.user!.id }, { transaction })
      else await TenantModule.create({ tenantId: tenant.id, moduleKey: key, enabled: value as boolean, updatedBy: req.user!.id }, { transaction })
    }
    const after = await TenantModule.enabledKeys(tenant.id, transaction)
    return {
      result: after,
      entry: { action: 'tenant.modules.update', tenantId: tenant.id, entityType: 'tenant', entityId: tenant.id, metadata: { before, after } },
    }
  })
  res.json({ modules })
}
