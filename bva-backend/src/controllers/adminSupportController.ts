import type { Request, Response } from 'express'
import { Op, type Transaction, type WhereOptions } from 'sequelize'
import { Agent, AgentRun, Tenant, User } from '../models/index.js'
import { AGENT_RUN_RESULTS } from '../models/agents.js'
import { issuePasswordReset } from '../services/passwordReset.js'
import { revokeUserAccess } from '../services/userAccess.js'
import { audited } from '../utils/audit.js'
import { clientIp } from '../utils/clientIp.js'
import { HttpError } from '../utils/httpError.js'
import { bodyOf, idParam, oneOf } from '../utils/validate.js'

async function tenantFor(req: Request, transaction?: Transaction) {
  const tenant = await Tenant.findByPk(idParam(req.params.id, 'Empresa'), { transaction, ...(transaction ? { lock: transaction.LOCK.UPDATE } : {}) })
  if (!tenant) throw new HttpError(404, 'Empresa no encontrada')
  return tenant
}

async function memberFor(req: Request, tenantId: string | number, transaction?: Transaction) {
  const user = await User.findOne({ where: { tenantId, id: idParam(req.params.userId, 'Usuario') }, transaction })
  if (!user) throw new HttpError(404, 'Usuario no encontrado')
  return user
}

/** Vista global de soporte: la salida nunca se consulta ni se serializa. */
export async function listAdminRuns(req: Request, res: Response): Promise<void> {
  const { tenantId, agent, result, before, limit } = req.query
  const where: WhereOptions = {}
  if (tenantId !== undefined) Object.assign(where, { tenantId: idParam(tenantId, 'Empresa') })
  if (result !== undefined) Object.assign(where, { result: oneOf(result, AGENT_RUN_RESULTS, 'Resultado') })
  if (before !== undefined) {
    if (typeof before !== 'string' || !/^\d{1,19}$/.test(before)) throw new HttpError(400, 'Parámetro before no válido')
    Object.assign(where, { id: { [Op.lt]: before } })
  }
  if (agent !== undefined && (typeof agent !== 'string' || !/^[a-z]{1,40}$/.test(agent))) throw new HttpError(400, 'Agente no válido')
  if (limit !== undefined && (typeof limit !== 'string' || !/^\d{1,3}$/.test(limit))) throw new HttpError(400, 'Límite no válido')
  const runs = await AgentRun.findAll({
    where, attributes: { exclude: ['output'] },
    include: [{ model: Agent, as: 'agent', attributes: ['code'], ...(agent ? { where: { code: agent } } : {}) }],
    order: [['id', 'DESC']], limit: Math.min(Math.max(Number(limit) || 50, 1), 100),
  })
  const tenants = await Tenant.findAll({ where: { id: { [Op.in]: [...new Set(runs.map((run) => run.tenantId))] } }, attributes: ['id', 'name'] })
  const names = new Map(tenants.map((tenant) => [String(tenant.id), tenant.name]))
  res.json({ runs: runs.map((run) => {
    const { output: _output, ...safe } = run.toPublic()
    return { ...safe, tenantId: String(run.tenantId), tenantName: names.get(String(run.tenantId)) ?? null }
  }) })
}

export async function listTenantUsers(req: Request, res: Response): Promise<void> {
  const tenant = await tenantFor(req)
  const users = await User.findAll({ where: { tenantId: tenant.id }, order: [['id', 'ASC']] })
  res.json({ users: users.map((user) => user.toPublic()) })
}

export async function updateTenantUser(req: Request, res: Response): Promise<void> {
  const body = bodyOf(req)
  if (Object.keys(body).some((key) => key !== 'status')) throw new HttpError(400, 'Solo se permite cambiar el estado')
  const status = oneOf(body.status, ['active', 'disabled'] as const, 'Estado')
  const user = await audited(req, async (transaction) => {
    const tenant = await tenantFor(req, transaction)
    const target = await memberFor(req, tenant.id, transaction)
    if (status === 'active' && target.email.endsWith('@anonimo.invalid')) throw new HttpError(409, 'Esta cuenta fue dada de baja y no se puede reactivar')
    if (status === 'disabled' && target.role === 'owner' && target.status === 'active') {
      const owners = await User.findAll({ where: { tenantId: tenant.id, role: 'owner', status: 'active' }, transaction, lock: transaction.LOCK.UPDATE })
      if (owners.length <= 1) throw new HttpError(409, 'La empresa debe conservar al menos un dueño activo')
    }
    const before = target.status
    await target.update({ status }, { transaction })
    if (status === 'disabled') await revokeUserAccess(target.id, { reason: 'user_disabled', transaction })
    return { result: target.toPublic(), entry: { action: status === 'disabled' ? 'user.disable' : 'user.update', tenantId: tenant.id, entityType: 'user', entityId: target.id, metadata: { before, status } } }
  })
  res.json({ user })
}

export async function sendTenantUserPasswordLink(req: Request, res: Response): Promise<void> {
  const sent = await audited(req, async (transaction) => {
    const tenant = await tenantFor(req, transaction)
    const target = await memberFor(req, tenant.id, transaction)
    if (target.status !== 'active') throw new HttpError(409, 'El usuario no está activo')
    const ok = await issuePasswordReset({ tenantId: tenant.id, userId: target.id, email: target.email, fullName: target.fullName, tenantSlug: tenant.slug, tenantName: tenant.name }, { ip: clientIp(req), transaction })
    return { result: ok, entry: { action: 'user.password_reset_sent', tenantId: tenant.id, entityType: 'user', entityId: target.id, metadata: { sent: ok } } }
  })
  if (!sent) throw new HttpError(429, 'Ya se enviaron varios enlaces a este usuario. Espere media hora.')
  res.status(202).json({ ok: true })
}
