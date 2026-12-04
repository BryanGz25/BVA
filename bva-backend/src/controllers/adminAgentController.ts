import type { Request, Response } from 'express'
import { AiAgent } from '../models/platform.js'
import { audited } from '../utils/audit.js'
import { HttpError } from '../utils/httpError.js'
import { assertTenantExists } from '../services/platformTenant.js'
import { defined, validated, validatedQuery } from '../middlewares/validateRequest.js'
import type { aiAgentChangesSchema, aiAgentListSchema, newAiAgentSchema } from '../validators/aiAgents.js'

async function findAgent(id: unknown): Promise<AiAgent> {
  const agent = await AiAgent.findByPk(String(id))
  if (!agent) throw new HttpError(404, 'Agente no encontrado')
  return agent
}

/** El detalle completo (con instrucciones) solo en la ficha; el listado no las trae. */
const listView = (agent: AiAgent) => {
  const { systemPrompt: _omit, ...rest } = agent.toJSON()
  return rest
}

/** GET /api/admin/ai-agents?status=&tenantId=&page= */
export async function listAgents(_req: Request, res: Response): Promise<void> {
  const { limit, offset, page, status, tenantId } = validatedQuery<typeof aiAgentListSchema>(res)
  const where = {
    ...(status ? { status } : {}),
    ...(tenantId ? { tenantId } : {}),
  }
  const { rows, count } = await AiAgent.findAndCountAll({ where, limit, offset, order: [['id', 'DESC']] })
  res.json({ items: rows.map(listView), total: count, page, limit })
}

/** GET /api/admin/ai-agents/:id */
export async function getAgent(req: Request, res: Response): Promise<void> {
  res.json({ agent: await findAgent(req.params.id) })
}

/** POST /api/admin/ai-agents */
export async function createAgent(req: Request, res: Response): Promise<void> {
  const input = defined(validated<typeof newAiAgentSchema>(res))
  await assertTenantExists(input.tenantId)
  const agent = await audited(req, async (transaction) => {
    const created = await AiAgent.create({ ...input, createdBy: req.user!.id }, { transaction })
    return {
      result: created,
      entry: { action: 'ai_agent.create', tenantId: created.tenantId, entityType: 'ai_agent', entityId: created.id, metadata: { ...input, systemPrompt: undefined } },
    }
  })
  res.status(201).json({ agent })
}

/** PATCH /api/admin/ai-agents/:id */
export async function updateAgent(req: Request, res: Response): Promise<void> {
  const agent = await findAgent(req.params.id)
  const input = defined(validated<typeof aiAgentChangesSchema>(res))
  await assertTenantExists(input.tenantId)
  const changed = Object.keys(input)
  const updated = await audited(req, async (transaction) => {
    await agent.update(input, { transaction })
    // Las instrucciones pueden ser largas: la bitácora guarda qué campos cambiaron, no su texto.
    return { result: agent, entry: { action: 'ai_agent.update', tenantId: agent.tenantId, entityType: 'ai_agent', entityId: agent.id, metadata: { fields: changed, status: input.status } } }
  })
  res.json({ agent: updated })
}

/** DELETE /api/admin/ai-agents/:id — se pausa en lugar de borrar. */
export async function pauseAgent(req: Request, res: Response): Promise<void> {
  const agent = await findAgent(req.params.id)
  await audited(req, async (transaction) => {
    await agent.update({ status: 'paused' }, { transaction })
    return { result: null, entry: { action: 'ai_agent.pause', tenantId: agent.tenantId, entityType: 'ai_agent', entityId: agent.id } }
  })
  res.status(204).end()
}
