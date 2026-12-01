import type { Request, Response } from 'express'
import { Op } from 'sequelize'
import { AGENTS, findAgent, type Role } from 'bva-agents'
import { AgentToken, Tenant } from '../models/index.js'
import { isPlatformTenant } from './agentController.js'
import { HttpError } from '../utils/httpError.js'
import { companyUser } from '../utils/companyUser.js'
import { generateAgentToken } from '../utils/agentToken.js'

const MAX_ACTIVE_TOKENS = 20
const DAY_MS = 86_400_000

/**
 * POST /api/agent-tokens  { name, agents: ['facturas', ...], expiresInDays: 90 }
 * Owner o admin crean un token para que los agentes trabajen solos (n8n, tareas programadas).
 * El token completo se devuelve UNA sola vez; después solo se ve su prefijo.
 */
export async function createAgentToken(req: Request, res: Response): Promise<void> {
  const user = companyUser(req)
  const { name, agents, expiresInDays = 90 } = (req.body ?? {}) as Record<string, unknown>
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 80) {
    throw new HttpError(400, 'Indica un nombre de hasta 80 caracteres (por ejemplo, "n8n facturas")')
  }
  if (!Array.isArray(agents) || agents.length === 0 || agents.length > AGENTS.length) {
    throw new HttpError(400, 'Indica la lista de agentes que podrá ejecutar')
  }
  const scopes = [...new Set(agents.map(String))]
  const platform = isPlatformTenant(await Tenant.findByPk(user.tenantId))
  for (const code of scopes) {
    const agent = findAgent(code)
    if (!agent || agent.code !== code || (agent.platformOnly && !platform)) {
      throw new HttpError(400, `Agente no válido: ${code.slice(0, 40)}`)
    }
    // Nadie entrega a un token más permisos de los que tiene.
    if (!agent.roles.includes(user.role as Role)) throw new HttpError(403, `Tu rol no puede ejecutar el agente ${code}`)
  }
  const days = Number(expiresInDays)
  if (!Number.isInteger(days) || days < 1 || days > 365) throw new HttpError(400, 'expiresInDays debe ser un entero entre 1 y 365')

  const now = new Date()
  const active = await AgentToken.count({ where: { tenantId: user.tenantId, revokedAt: null, expiresAt: { [Op.gt]: now } } })
  if (active >= MAX_ACTIVE_TOKENS) throw new HttpError(409, `La empresa ya tiene ${MAX_ACTIVE_TOKENS} tokens activos; revoca alguno`)

  const { token, prefix, tokenHash } = generateAgentToken()
  const created = await AgentToken.create({
    tenantId: user.tenantId,
    createdBy: user.id,
    name: name.trim(),
    prefix,
    tokenHash,
    scopes,
    expiresAt: new Date(now.getTime() + days * DAY_MS),
  })
  res.status(201).json({ token, agentToken: created.toPublic() })
}

/** GET /api/agent-tokens — tokens de la empresa (sin el secreto). */
export async function listAgentTokens(req: Request, res: Response): Promise<void> {
  const tokens = await AgentToken.findAll({ where: { tenantId: companyUser(req).tenantId }, order: [['id', 'DESC']], limit: 100 })
  res.json({ agentTokens: tokens.map((t) => t.toPublic()) })
}

/** DELETE /api/agent-tokens/:id — revoca el token al instante. Queda en la lista como historial. */
export async function revokeAgentToken(req: Request, res: Response): Promise<void> {
  if (!/^\d{1,19}$/.test(String(req.params.id))) throw new HttpError(404, 'Token no encontrado')
  const token = await AgentToken.findOne({ where: { tenantId: companyUser(req).tenantId, id: req.params.id } })
  if (!token) throw new HttpError(404, 'Token no encontrado')
  if (!token.revokedAt) await token.update({ revokedAt: new Date() })
  res.status(204).end()
}
