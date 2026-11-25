import type { Request, Response } from 'express'
import { Tenant } from '../models/index.js'
import { AiAgent, AGENT_PROVIDERS, AGENT_STATUSES } from '../models/platform.js'
import { audited } from '../utils/audit.js'
import { HttpError } from '../utils/httpError.js'
import { bodyOf, idParam, oneOf, optionalText, optionalUrl, pageParams, queryText, text } from '../utils/validate.js'

type AgentInput = Partial<Pick<AiAgent, 'tenantId' | 'name' | 'description' | 'provider' | 'model' | 'systemPrompt' | 'webhookUrl' | 'credentialRef' | 'status'>>

const CREDENTIAL_REF = /^[A-Za-z0-9_.-]{1,80}$/

async function parseAgent(body: Record<string, unknown>, creating: boolean): Promise<AgentInput> {
  const out: AgentInput = {}
  if (creating || body.name !== undefined) out.name = text(body.name, 'Nombre', 120)
  if (body.description !== undefined) out.description = optionalText(body.description, 'Descripción', 500) ?? null
  if (creating || body.provider !== undefined) out.provider = oneOf(body.provider, AGENT_PROVIDERS, 'Proveedor')
  if (body.model !== undefined) out.model = optionalText(body.model, 'Modelo', 80) ?? null
  if (creating || body.systemPrompt !== undefined) out.systemPrompt = text(body.systemPrompt, 'Instrucciones del agente', 8000)
  // El webhook (p. ej. n8n) debe ser https: el servidor nunca llama a direcciones sin cifrar.
  if (body.webhookUrl !== undefined) out.webhookUrl = optionalUrl(body.webhookUrl, 'Webhook', { httpsOnly: true }) ?? null
  if (body.credentialRef !== undefined) {
    const ref = optionalText(body.credentialRef, 'Referencia de credencial', 80)
    if (ref && !CREDENTIAL_REF.test(ref)) throw new HttpError(400, 'Referencia de credencial: solo letras, números, punto, guion y guion bajo')
    out.credentialRef = ref ?? null
  }
  if (body.status !== undefined) out.status = oneOf(body.status, AGENT_STATUSES, 'Estado')
  if (body.tenantId !== undefined) {
    if (body.tenantId === null) out.tenantId = null
    else {
      const tenantId = idParam(String(body.tenantId), 'Empresa')
      if (!(await Tenant.findByPk(tenantId))) throw new HttpError(404, 'Empresa no encontrada')
      out.tenantId = tenantId
    }
  }
  return out
}

async function findAgent(idValue: unknown): Promise<AiAgent> {
  const agent = await AiAgent.findByPk(idParam(idValue, 'Agente'))
  if (!agent) throw new HttpError(404, 'Agente no encontrado')
  return agent
}

/** El detalle completo (con instrucciones) solo en la ficha; el listado no las trae. */
const listView = (agent: AiAgent) => {
  const { systemPrompt: _omit, ...rest } = agent.toJSON()
  return rest
}

/** GET /api/admin/ai-agents?status=&tenantId=&page= */
export async function listAgents(req: Request, res: Response): Promise<void> {
  const { limit, offset, page } = pageParams(req.query)
  const status = queryText(req.query.status, 12)
  const tenantId = queryText(req.query.tenantId, 18)
  const where = {
    ...(status ? { status: oneOf(status, AGENT_STATUSES, 'Estado') } : {}),
    ...(tenantId ? { tenantId: idParam(tenantId, 'Empresa') } : {}),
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
  const input = await parseAgent(bodyOf(req), true)
  const agent = await audited(req, async (transaction) => {
    const created = await AiAgent.create({ ...(input as Required<Pick<AgentInput, 'name' | 'provider' | 'systemPrompt'>>), createdBy: req.user!.id }, { transaction })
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
  const input = await parseAgent(bodyOf(req), false)
  if (Object.keys(input).length === 0) throw new HttpError(400, 'No hay cambios que guardar')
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
