import type { Request, Response } from 'express'
import { Op, type WhereOptions } from 'sequelize'
import { AgentInputError, findAgent, runAgent, type AgentDefinition } from 'bva-agents'
import { Agent, AgentLicense, AgentRun, Tenant, User } from '../models/index.js'
import type { UserArea } from '../models/User.js'
import { areaAllowsAgent } from '../services/agentAreas.js'
import { AGENT_RUN_RESULTS } from '../models/agents.js'
import { agentsForTenant, callerCanRun, isPlatformTenant } from '../services/agentAccess.js'
import { createAgentDataPort } from '../services/agentDataPort.js'
import { getLlmClient } from '../services/agentService.js'
import { audited } from '../utils/audit.js'
import { HttpError } from '../utils/httpError.js'
import { companyUser } from '../utils/companyUser.js'
import { logger } from '../utils/logger.js'
import type { AgentCaller } from '../types/express.js'

/** Área del colaborador (rol `agent`); para los demás roles y los tokens no se filtra por área. */
async function callerArea(caller: AgentCaller): Promise<UserArea | null> {
  if (caller.kind !== 'user' || caller.role !== 'agent') return null
  const user = await User.findOne({ where: { id: caller.userId, tenantId: caller.tenantId }, attributes: ['area'] })
  return user?.area ?? null
}

/** ¿El agente es del área del colaborador? (los demás roles ven todo lo que su rol permite). */
const inCallerArea = (caller: AgentCaller, area: UserArea | null, agent: AgentDefinition) =>
  caller.kind !== 'user' || areaAllowsAgent(caller.role, area, agent.area)

/** Códigos de agente con licencia vigente para la empresa. */
async function licensedCodes(tenantId: string, now = new Date()): Promise<Set<string>> {
  const licenses = await AgentLicense.findAll({
    where: { tenantId, ...AgentLicense.activeAt(now) },
    include: [{ model: Agent, attributes: ['code'], where: { isActive: true } }],
  })
  return new Set(licenses.map((l) => (l as unknown as { Agent: { code: string } }).Agent.code))
}

/**
 * GET /api/agents — catálogo para la plataforma: qué agentes existen, cuáles tiene licencia
 * la empresa y cuáles puede ejecutar quien pregunta.
 */
export async function listAgents(req: Request, res: Response): Promise<void> {
  const caller = req.agentCaller!
  const [licensed, tenant, area] = await Promise.all([licensedCodes(caller.tenantId), Tenant.findByPk(caller.tenantId), callerArea(caller)])
  const visible = agentsForTenant(isPlatformTenant(tenant)).filter((agent) => inCallerArea(caller, area, agent))
  const agents = visible.filter((agent) => caller.kind === 'user' || caller.scopes.includes(agent.code)).map((agent) => ({
    code: agent.code,
    slug: agent.slug,
    name: agent.name,
    area: agent.area,
    description: agent.description,
    inputExample: agent.inputExample,
    licensed: licensed.has(agent.code),
    canRun: licensed.has(agent.code) && callerCanRun(caller, agent),
  }))
  res.json({ agents, configured: getLlmClient() !== null })
}

/** POST /api/agents/rag/ask — la ruta de la matriz de permisos para el agente `rag`. */
export async function askRag(req: Request, res: Response): Promise<void> {
  req.params.slug = 'rag'
  await runAgentHandler(req, res)
}

/**
 * POST /api/agents/:slug/run  (y POST /api/agents/rag/ask, como en la matriz de permisos)
 * Cuerpo: la entrada del agente. Revisa permiso, licencia y entrada; ejecuta el agente de forma
 * autónoma y deja la ejecución en la bitácora, salga bien o mal.
 */
export async function runAgentHandler(req: Request, res: Response): Promise<void> {
  const caller = req.agentCaller!
  const agent = findAgent(String(req.params.slug ?? ''))
  if (!agent) throw new HttpError(404, 'Ese agente no existe')
  if (!callerCanRun(caller, agent)) throw new HttpError(403, 'No tienes permiso para ejecutar este agente')
  if (!inCallerArea(caller, await callerArea(caller), agent)) throw new HttpError(403, 'Este agente no corresponde a su área')

  const [tenant, catalogEntry, licensed] = await Promise.all([
    Tenant.findOne({ where: { id: caller.tenantId, status: { [Op.in]: ['trial', 'active'] } } }),
    Agent.findOne({ where: { code: agent.code, isActive: true } }),
    licensedCodes(caller.tenantId),
  ])
  if (!tenant || !catalogEntry) throw new HttpError(403, 'La empresa no puede usar agentes en este momento')
  const platform = isPlatformTenant(tenant)
  // Para una empresa cliente, un agente interno de BVA "no existe".
  if (agent.platformOnly && !platform) throw new HttpError(404, 'Ese agente no existe')
  if (!licensed.has(agent.code)) throw new HttpError(402, 'La empresa no tiene licencia vigente para este agente')

  const now = new Date()
  let input
  try {
    input = agent.parseInput(req.body ?? {}, { now, timezone: tenant.timezone })
  } catch (error) {
    if (error instanceof AgentInputError) throw new HttpError(400, error.message)
    throw error
  }

  const llm = getLlmClient()
  if (!llm) throw new HttpError(503, 'Los agentes de IA no están configurados en el servidor')

  const startedAt = Date.now()
  const outcome = await runAgent(
    agent,
    input,
    {
      tenantId: String(tenant.id),
      tenantName: tenant.name,
      currency: tenant.currency,
      timezone: tenant.timezone,
      now,
      data: createAgentDataPort(tenant.id, { platform, timezone: tenant.timezone }),
    },
    llm,
  )
  if (outcome.internalError) {
    logger.error('fallo interno de un agente', { agent: agent.code, tenantId: String(tenant.id), error: outcome.internalError })
  }

  const run = await AgentRun.create({
    tenantId: tenant.id,
    agentId: catalogEntry.id,
    userId: caller.kind === 'user' ? caller.userId : null,
    tokenId: caller.kind === 'token' ? caller.tokenId : null,
    trigger: caller.kind,
    inputSummary: agent.summarize(input).slice(0, 500),
    result: outcome.result,
    output: outcome.output,
    reviewReason: outcome.reviewReason?.slice(0, 300) ?? null,
    error: outcome.error?.slice(0, 300) ?? null,
    steps: outcome.steps,
    promptTokens: outcome.usage.promptTokens,
    completionTokens: outcome.usage.completionTokens,
    cacheHitTokens: outcome.usage.cacheHitTokens,
    durationMs: Date.now() - startedAt,
  })
  run.agent = catalogEntry
  res.status(outcome.result === 'error' ? 502 : 200).json({ run: run.toPublic() })
}

const MAX_PAGE = 100

/**
 * GET /api/agent-runs?agent=facturas&result=revisar&limit=50&before=123
 * Bitácora. Owner, admin y auditor (viewer) ven la de la empresa; un colaborador solo las suyas.
 */
export async function listRuns(req: Request, res: Response): Promise<void> {
  const user = companyUser(req)
  const { agent, result, limit, before } = req.query
  const where: WhereOptions = { tenantId: user.tenantId }
  if (user.role === 'agent') Object.assign(where, { userId: user.id })
  if (typeof result === 'string') {
    if (!(AGENT_RUN_RESULTS as readonly string[]).includes(result)) throw new HttpError(400, 'Resultado no válido')
    Object.assign(where, { result })
  }
  if (typeof before === 'string') {
    if (!/^\d{1,19}$/.test(before)) throw new HttpError(400, 'Parámetro before no válido')
    Object.assign(where, { id: { [Op.lt]: before } })
  }
  const pageSize = Math.min(Math.max(Number(limit) || 50, 1), MAX_PAGE)
  const runs = await AgentRun.findAll({
    where,
    include: [{ model: Agent, as: 'agent', attributes: ['code'], ...(typeof agent === 'string' ? { where: { code: agent } } : {}) }],
    order: [['id', 'DESC']],
    limit: pageSize,
  })
  // El auditor (viewer) ve qué se hizo, pero no la salida: puede traer datos personales.
  res.json({ runs: runs.map((run) => (user.role === 'viewer' ? withoutOutput(run.toPublic()) : run.toPublic())) })
}

const withoutOutput = ({ output: _output, ...rest }: ReturnType<AgentRun['toPublic']>) => rest

/** POST /api/agent-runs/:id/approve — owner o admin aprueban una salida que quedó en "revisar". */
export async function approveRun(req: Request, res: Response): Promise<void> {
  const user = companyUser(req)
  if (!/^\d{1,19}$/.test(String(req.params.id))) throw new HttpError(404, 'Ejecución no encontrada')
  const run = await AgentRun.findOne({
    where: { tenantId: user.tenantId, id: req.params.id },
    include: [{ model: Agent, as: 'agent', attributes: ['code'] }],
  })
  if (!run) throw new HttpError(404, 'Ejecución no encontrada')
  if (run.result !== 'revisar') throw new HttpError(409, 'Solo se aprueban ejecuciones que quedaron en revisión')
  if (run.approvedBy) throw new HttpError(409, 'Esta ejecución ya fue aprobada')

  // UPDATE condicional (solo si nadie la aprobó): de dos aprobaciones simultáneas gana una y la
  // otra recibe 409. La aprobación y su registro en la bitácora van en la misma transacción.
  await audited(req, async (transaction) => {
    const [affected] = await AgentRun.update(
      { approvedBy: user.id, approvedAt: new Date() },
      { where: { id: run.id, tenantId: user.tenantId, result: 'revisar', approvedBy: null }, transaction },
    )
    if (!affected) throw new HttpError(409, 'Esta ejecución ya fue aprobada')
    return {
      result: null,
      entry: {
        action: 'agent_run.approve',
        tenantId: user.tenantId,
        entityType: 'agent_run',
        entityId: run.id,
        metadata: { agent: run.agent?.code ?? null, reviewReason: run.reviewReason },
      },
    }
  })
  await run.reload()
  res.json({ run: run.toPublic() })
}
