import type { Request, Response } from 'express'
import { Tenant, TenantModule, User } from '../models/index.js'
import { ClientRequest } from '../models/platform.js'
import { DeletionRequest } from '../models/governance.js'
import { audited } from '../utils/audit.js'
import { HttpError } from '../utils/httpError.js'
import { matchesPassword } from '../utils/password.js'
import { trackingCodeFor } from '../utils/trackingCode.js'
import { validated, validatedQuery } from '../middlewares/validateRequest.js'
import type { pageSchema } from '../validators/common.js'
import type { deletionRequestSchema } from '../validators/panel.js'

/** Usuario de empresa con sesión; el tenant sale siempre de la sesión, nunca del cuerpo. */
function tenantUser(req: Request): { tenantId: string | number; id: string | number; role: string } {
  if (req.user?.kind !== 'user' || !req.user.tenantId) throw new HttpError(401, 'Inicie sesión para continuar')
  return { tenantId: req.user.tenantId, id: req.user.id, role: req.user.role }
}

/** GET /api/tenant — la empresa del usuario: marca, estado y módulos habilitados. */
export async function getMyTenant(req: Request, res: Response): Promise<void> {
  const { tenantId } = tenantUser(req)
  const tenant = await Tenant.findByPk(tenantId)
  if (!tenant) throw new HttpError(404, 'Empresa no encontrada')
  res.json({
    tenant: {
      name: tenant.name,
      slug: tenant.slug,
      status: tenant.status,
      industry: tenant.industry,
      primaryColor: tenant.primaryColor,
      logoUrl: tenant.logoUrl,
      decor: tenant.decor,
      createdAt: tenant.createdAt,
    },
    modules: await TenantModule.enabledKeys(tenantId),
  })
}

/**
 * GET /api/users — usuarios de la empresa (owner, admin y auditor). Nunca incluye hashes;
 * el auditor (viewer) tampoco ve la fecha del último ingreso.
 */
export async function listUsers(req: Request, res: Response): Promise<void> {
  const { tenantId, role } = tenantUser(req)
  const users = await User.findAll({ where: { tenantId }, order: [['createdAt', 'ASC']], limit: 200 })
  res.json({ items: users.map((u) => (role === 'viewer' ? { ...u.toPublic(), lastLoginAt: null } : u.toPublic())) })
}

/**
 * GET /api/tenant/requests?page= — solicitudes que dejaron los clientes de la empresa en su sitio.
 * Son datos personales de terceros: el visor (viewer) no los ve (ver la ruta).
 */
export async function listMyRequests(req: Request, res: Response): Promise<void> {
  const { tenantId } = tenantUser(req)
  const { limit, offset, page } = validatedQuery<typeof pageSchema>(res)
  const { rows, count } = await ClientRequest.findAndCountAll({ where: { tenantId }, order: [['createdAt', 'DESC']], limit, offset })
  res.json({
    page,
    total: count,
    items: rows.map((r) => ({
      id: r.id,
      code: trackingCodeFor(r.id),
      type: r.type,
      status: r.status,
      name: r.name,
      email: r.email,
      phone: r.phone,
      message: r.message,
      createdAt: r.createdAt,
    })),
  })
}

const publicDeletion = (d: DeletionRequest) => ({ id: d.id, status: d.status, reason: d.reason, createdAt: d.createdAt, resolvedAt: d.resolvedAt })

/**
 * POST /api/account/deletion-requests { password, reason? } — el usuario pide dar de baja su cuenta.
 * Confirma su identidad con la contraseña. El único dueño activo no puede: debe pedir el cierre de
 * la empresa a BVA. Queda en la bitácora; el super administrador la resuelve.
 */
export async function createDeletionRequest(req: Request, res: Response): Promise<void> {
  const me = tenantUser(req)
  const { password, reason } = validated<typeof deletionRequestSchema>(res)
  const user = await User.scope('withPassword').findOne({ where: { tenantId: me.tenantId, id: me.id } })
  if (!(await matchesPassword(user?.passwordHash, password)) || !user) {
    throw new HttpError(403, 'La contraseña no es correcta')
  }
  if (user.role === 'owner') {
    const owners = await User.count({ where: { tenantId: me.tenantId, role: 'owner', status: 'active' } })
    if (owners <= 1) throw new HttpError(409, 'Es el único dueño de la empresa: pida el cierre de la cuenta a BVA')
  }
  if (await DeletionRequest.findOne({ where: { tenantId: me.tenantId, userId: me.id, status: 'pending' } })) {
    throw new HttpError(409, 'Ya tiene una solicitud de baja en revisión')
  }
  try {
    const created = await audited(req, async (transaction) => {
      // `pendingUserId` es único: de dos envíos simultáneos solo uno crea la solicitud.
      const row = await DeletionRequest.create({ tenantId: me.tenantId, userId: me.id, reason, pendingUserId: me.id }, { transaction })
      return {
        result: row,
        entry: { action: 'account.deletion_request', tenantId: me.tenantId, entityType: 'deletion_request', entityId: row.id },
      }
    })
    res.status(201).json({ request: publicDeletion(created) })
  } catch (error) {
    if ((error as { name?: string }).name === 'SequelizeUniqueConstraintError') {
      throw new HttpError(409, 'Ya tiene una solicitud de baja en revisión')
    }
    throw error
  }
}

/** GET /api/account/deletion-requests — las solicitudes de baja del propio usuario. */
export async function myDeletionRequests(req: Request, res: Response): Promise<void> {
  const me = tenantUser(req)
  const rows = await DeletionRequest.findAll({ where: { tenantId: me.tenantId, userId: me.id }, order: [['createdAt', 'DESC']], limit: 20 })
  res.json({ items: rows.map(publicDeletion) })
}
