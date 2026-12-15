import type { Request, Response } from 'express'
import { Op, type WhereOptions } from 'sequelize'
import { findAgent, formOf, type AgentDefinition } from 'bva-agents'
import { Agent, AgentRun, Tenant, User } from '../models/index.js'
import type { UserArea } from '../models/User.js'
import { areaAllowsAgent } from '../services/agentAreas.js'
import { agentsForTenant, callerCanRun, isPlatformTenant } from '../services/agentAccess.js'
import { executeAgent } from '../services/agentExecution.js'
import { ACTIONS_OF } from '../services/agentActions.js'
import { AGENT_NEEDS, enabledModules, missingFor } from '../services/agentModules.js'
import { licensedCodes } from '../services/agentLicenses.js'
import { releaseRun, reserveRun } from '../services/agentQuota.js'
import { getLlmClient } from '../services/agentService.js'
import { audited } from '../utils/audit.js'
import { HttpError } from '../utils/httpError.js'
import { companyUser } from '../utils/companyUser.js'
import type { AgentCaller } from '../types/express.js'
import { validated, validatedQuery } from '../middlewares/validateRequest.js'
import type { agentInputSchema } from '../validators/agents.js'
import type { reliabilitySchema, runListSchema } from '../validators/agentRuns.js'
import { reliabilityByAgent } from '../services/agentReliability.js'
import { catalogStatus } from '../services/catalogStatus.js'

/** Área del colaborador (rol `agent`); para los demás roles y los tokens no se filtra por área. */
async function callerArea(caller: AgentCaller): Promise<UserArea | null> {
  if (caller.kind !== 'user' || caller.role !== 'agent') return null
  const user = await User.findOne({ where: { id: caller.userId, tenantId: caller.tenantId }, attributes: ['area'] })
  return user?.area ?? null
}

/** ¿El agente es del área del colaborador? (los demás roles ven todo lo que su rol permite). */
const inCallerArea = (caller: AgentCaller, area: UserArea | null, agent: AgentDefinition) =>
  caller.kind !== 'user' || areaAllowsAgent(caller.role, area, agent.area)

/**
 * GET /api/agents — catálogo para la plataforma: qué agentes existen, cuáles tiene licencia
 * la empresa y cuáles puede ejecutar quien pregunta.
 */
/**
 * GET /api/agents/catalog-status — productos y servicios activos de la empresa. Con el catálogo
 * vacío, atención y preguntas frecuentes no pueden dar precios: el panel lo avisa.
 */
export async function getCatalogStatus(req: Request, res: Response): Promise<void> {
  res.json(await catalogStatus(req.agentCaller!.tenantId))
}

export async function listAgents(req: Request, res: Response): Promise<void> {
  const caller = req.agentCaller!
  const [licensed, tenant, area, modules] = await Promise.all([
    licensedCodes(caller.tenantId), Tenant.findByPk(caller.tenantId), callerArea(caller), enabledModules(caller.tenantId),
  ])
  const visible = agentsForTenant(isPlatformTenant(tenant)).filter((agent) => inCallerArea(caller, area, agent))
  const agents = visible.filter((agent) => caller.kind === 'user' || caller.scopes.includes(agent.code)).map((agent) => ({
    code: agent.code,
    slug: agent.slug,
    name: agent.name,
    area: agent.area,
    description: agent.description,
    inputExample: agent.inputExample,
    form: formOf(agent.code),
    licensed: licensed.has(agent.code),
    canRun: licensed.has(agent.code) && callerCanRun(caller, agent),
    // Módulos que usa (datos y acción), los que le faltan a la empresa y qué se puede hacer con el resultado.
    needs: AGENT_NEEDS[agent.code] ?? { data: [], action: null },
    missing: missingFor(agent.code, modules),
    actions: ACTIONS_OF[agent.code] ?? [],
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
  if (!callerCanRun(caller, agent)) throw new HttpError(403, 'No tiene permiso para ejecutar este agente')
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
  const source = licensed.get(agent.code)
  if (!source) throw new HttpError(402, 'La empresa no tiene licencia vigente para este agente')

  // Cupo del mes (la empresa de BVA no tiene tope). Si la ejecución no llega a servirle al
  // cliente por un fallo que no es suyo, la ejecución se le devuelve.
  const reservation = platform ? null : await reserveRun(tenant.id, agent.code, source)
  let run
  try {
    run = await executeAgent({
      tenant,
      agent,
      catalogEntry,
      body: validated<typeof agentInputSchema>(res).input,
      platform,
      userId: caller.kind === 'user' ? caller.userId : null,
      tokenId: caller.kind === 'token' ? caller.tokenId : null,
      trigger: caller.kind,
    })
  } catch (error) {
    await releaseRun(reservation)
    throw error
  }
  if (run.result === 'error') await releaseRun(reservation)
  res.status(run.result === 'error' ? 502 : 200).json({ run: run.toPublic() })
}


/**
 * GET /api/agent-runs?agent=facturas&result=revisar&limit=50&before=123
 * Bitácora. Owner, admin y auditor (viewer) ven la de la empresa; un colaborador solo las suyas.
 */
/**
 * GET /api/agent-runs/reliability?days=30 — fiabilidad de los agentes de la empresa: terminaron bien,
 * pidieron aprobación por diseño, quedaron con verificación pendiente o fallaron.
 */
export async function getReliability(req: Request, res: Response): Promise<void> {
  const user = companyUser(req)
  const { days } = validatedQuery<typeof reliabilitySchema>(res)
  const since = new Date(Date.now() - days * 86_400_000)
  const { total, byAgent } = await reliabilityByAgent({ tenantId: user.tenantId, executedAt: { [Op.gte]: since } })
  res.json({ since, days, total, byAgent })
}

export async function listRuns(req: Request, res: Response): Promise<void> {
  const user = companyUser(req)
  const { agent, result, limit: pageSize, before } = validatedQuery<typeof runListSchema>(res)
  const where: WhereOptions = {
    tenantId: user.tenantId,
    ...(user.role === 'agent' ? { userId: user.id } : {}),
    ...(result ? { result } : {}),
    ...(before ? { id: { [Op.lt]: before } } : {}),
  }
  const runs = await AgentRun.findAll({
    where,
    include: [{ model: Agent, as: 'agent', attributes: ['code'], ...(agent ? { where: { code: agent } } : {}) }],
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
  const run = await AgentRun.findOne({
    where: { tenantId: user.tenantId, id: String(req.params.id) },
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
