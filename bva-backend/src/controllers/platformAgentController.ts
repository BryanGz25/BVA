import type { Request, Response } from 'express'
import { Op } from 'sequelize'
import { findAgent } from 'bva-agents'
import { Agent, Tenant } from '../models/index.js'
import { AuditLog } from '../models/security.js'
import { executeAgent } from '../services/agentExecution.js'
import { auditContext } from '../utils/audit.js'
import { validated } from '../middlewares/validateRequest.js'
import type { agentInputSchema } from '../validators/agents.js'
import { HttpError } from '../utils/httpError.js'

/**
 * POST /api/platform/agents/clients/run { dias? } — el super administrador ejecuta el agente 16
 * (seguimiento de clientes de BVA, solo cifras agregadas). Es interno: no requiere licencia. La
 * ejecución queda en la bitácora de agentes de la empresa de plataforma y en la de auditoría.
 */
export async function runClientFollowUp(req: Request, res: Response): Promise<void> {
  const agent = findAgent('clients')
  const [tenant, catalogEntry] = await Promise.all([
    Tenant.findOne({ where: { isPlatform: true, status: { [Op.in]: ['trial', 'active'] } } }),
    agent ? Agent.findOne({ where: { code: agent.code, isActive: true } }) : null,
  ])
  if (!agent || !catalogEntry) throw new HttpError(404, 'Ese agente no existe')
  if (!tenant) throw new HttpError(409, 'No hay una empresa de plataforma configurada')
  const run = await executeAgent({
    tenant, agent, catalogEntry, body: validated<typeof agentInputSchema>(res).input, platform: true, userId: null, tokenId: null, trigger: 'user',
  })
  await AuditLog.record(auditContext(req), {
    action: 'platform.agent_clients.run', tenantId: tenant.id, entityType: 'agent_run', entityId: run.id, metadata: { result: run.result },
  })
  res.status(run.result === 'error' ? 502 : 200).json({ run: run.toPublic() })
}
