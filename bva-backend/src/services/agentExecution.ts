import { recordBotEffects } from './agentBotActions.js'
import { AgentInputError, runAgent, type AgentDefinition } from 'bva-agents'
import { config } from '../config/env.js'
import { AgentRun, TenantModule, type Agent, type Tenant } from '../models/index.js'
import { agendaReady } from './availability.js'
import type { Id } from '../models/shared.js'
import { HttpError } from '../utils/httpError.js'
import { logger } from '../utils/logger.js'
import { createAgentDataPort } from './agentDataPort.js'
import { getLlmClient } from './agentService.js'

export type AgentExecution = {
  tenant: Tenant
  agent: AgentDefinition
  catalogEntry: Agent
  /** Cuerpo de la petición: la entrada del agente, todavía sin validar. */
  body: unknown
  platform: boolean
  userId: Id | null
  tokenId: Id | null
  trigger: 'user' | 'token' | 'schedule'
}

/**
 * Valida la entrada, ejecuta el agente y deja la ejecución en la bitácora, salga bien o mal.
 * Los permisos y la licencia se revisan antes de llamar.
 */
export async function executeAgent({ tenant, agent, catalogEntry, body, platform, userId, tokenId, trigger }: AgentExecution): Promise<AgentRun> {
  const now = new Date()
  let input
  try {
    input = agent.parseInput(body ?? {}, { now, timezone: tenant.timezone })
  } catch (error) {
    if (error instanceof AgentInputError) throw new HttpError(400, error.message)
    throw error
  }

  const llm = getLlmClient(agent.code)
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
      // La agenda (disponibilidad) solo con el módulo de citas y el horario configurado.
      capabilities: { agenda: await agendaReady(tenant.id, await TenantModule.enabledKeys(tenant.id)) },
    },
    llm,
    { deadlineMs: config.agents.runDeadlineMs },
  )
  if (outcome.internalError) {
    logger.error('fallo interno de un agente', { agent: agent.code, tenantId: String(tenant.id), error: outcome.internalError })
  }

  const run = await AgentRun.create({
    tenantId: tenant.id,
    agentId: catalogEntry.id,
    userId,
    tokenId,
    trigger,
    inputSummary: agent.summarize(input).slice(0, 500),
    result: outcome.result,
    output: outcome.output,
    reviewReason: outcome.reviewReason?.slice(0, 300) ?? null,
    reviewKind: outcome.result === 'revisar' ? outcome.reviewKind : null,
    error: outcome.error?.slice(0, 300) ?? null,
    steps: outcome.steps,
    promptTokens: outcome.usage.promptTokens,
    completionTokens: outcome.usage.completionTokens,
    cacheHitTokens: outcome.usage.cacheHitTokens,
    durationMs: Date.now() - startedAt,
    provider: outcome.llm?.provider ?? null,
    model: outcome.llm?.model ?? null,
  })
  await recordBotEffects(tenant.id, run.id, outcome.effects ?? [])
  run.agent = catalogEntry
  return run
}
