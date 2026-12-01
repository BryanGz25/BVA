import type { RequestHandler } from 'express'
import { Op } from 'sequelize'
import { AgentToken, Tenant, User } from '../models/index.js'
import { HttpError } from '../utils/httpError.js'
import { agentTokenMatches, parseAgentToken } from '../utils/agentToken.js'
import { verifyToken } from './verifyToken.js'

/** `Authorization: Bearer bva_agt_...`: credencial de n8n o de tareas autónomas (sin cookie). */
export const BEARER_AGENT = /^Bearer (bva_agt_\S+)$/

const unauthorized = (message: string) =>
  new HttpError(401, message, { headers: { 'WWW-Authenticate': 'Bearer error="invalid_token"' } })

/**
 * Autoriza las rutas de agentes con cualquiera de las dos credenciales:
 *   - Sesión de un usuario de empresa (cookie, `verifyToken`): req.agentCaller.kind = 'user'
 *   - Token de agente `bva_agt_...` (n8n o tareas autónomas): req.agentCaller.kind = 'token'
 * En ambos casos la empresa sale de la credencial, nunca del cuerpo de la petición.
 * El super administrador no pertenece a ninguna empresa: no ejecuta agentes por aquí.
 */
export const verifyAgentAuth: RequestHandler = async (req, res, next) => {
  const agentToken = (req.get('authorization') ?? '').match(BEARER_AGENT)?.[1]
  if (!agentToken) {
    return verifyToken(req, res, (error?: unknown) => {
      if (error) return next(error)
      const user = req.user
      if (!user || user.kind !== 'user' || !user.tenantId) {
        return next(new HttpError(403, 'No tiene permiso para esta acción'))
      }
      req.agentCaller = { kind: 'user', tenantId: user.tenantId, userId: user.id, role: user.role }
      return next()
    })
  }

  const prefix = parseAgentToken(agentToken)
  if (!prefix) return next(unauthorized('Token de agente inválido'))

  const now = new Date()
  const stored = await AgentToken.scope('withHash').findOne({
    where: { prefix, revokedAt: null, expiresAt: { [Op.gt]: now } },
  })
  // Mismo mensaje si no existe, venció, fue revocado o no coincide: no se revela cuál.
  if (!stored || !agentTokenMatches(agentToken, stored.tokenHash)) {
    return next(unauthorized('Token de agente inválido o vencido'))
  }
  // La empresa debe seguir activa y quien creó el token también: un token no sobrevive a su dueño.
  const [tenant, creator] = await Promise.all([
    Tenant.findOne({ where: { id: stored.tenantId, status: { [Op.in]: ['trial', 'active'] } } }),
    User.findOne({ where: { id: stored.createdBy, tenantId: stored.tenantId, status: 'active' }, attributes: ['id'] }),
  ])
  if (!tenant || !creator) return next(unauthorized('Token de agente inválido o vencido'))

  await stored.update({ lastUsedAt: now })
  req.agentCaller = { kind: 'token', tenantId: String(stored.tenantId), tokenId: String(stored.id), scopes: stored.scopes }
  return next()
}
