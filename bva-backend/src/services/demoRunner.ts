import { findAgent, runAgent, type AgentOutput, type RunResult, type ToolTrace } from 'bva-agents'
import { config } from '../config/env.js'
import { HttpError } from '../utils/httpError.js'
import { logger } from '../utils/logger.js'
import { getLlmClient } from './agentService.js'
import { createDemoPort, DEMO_TIMEZONE } from './demoData.js'
import { DEMO_CLOCK, findScenario } from './demoScenarios.js'

/** Lo que la página de la demostración recibe de una ejecución en vivo. */
export type DemoRun = {
  scenario: string
  agent: string
  result: RunResult
  output: AgentOutput | null
  reviewReason: string | null
  tools: ToolTrace[]
  steps: number
  durationMs: number
  tokens: number
}

/** Topes de la demo pública. En memoria: valen por instancia de la API (ver `.env.example`). */
const budget = { day: '', used: 0, active: 0 }

const today = () => new Date().toISOString().slice(0, 10)

/** ¿Se puede ejecutar la IA en vivo ahora? (apagada, sin llave o tope del día alcanzado → no). */
export function liveAvailable(): boolean {
  if (!config.demo.enabled || getLlmClient() === null) return false
  if (budget.day !== today()) return true
  return budget.used < config.demo.dailyRuns
}

/** Reserva un cupo del día y uno simultáneo; devuelve cómo liberar el simultáneo. */
function reserve(): () => void {
  if (budget.day !== today()) Object.assign(budget, { day: today(), used: 0 })
  if (!config.demo.enabled) throw new HttpError(503, 'La demostración en vivo está apagada', { code: 'demo_off' })
  if (budget.used >= config.demo.dailyRuns) throw new HttpError(503, 'La demostración en vivo llegó a su límite de hoy', { code: 'demo_daily_cap' })
  if (budget.active >= config.demo.concurrentRuns) throw new HttpError(503, 'Hay muchas demostraciones en curso. Intente de nuevo en un momento', { code: 'demo_busy' })
  budget.used += 1
  budget.active += 1
  let released = false
  return () => {
    if (!released) budget.active -= 1
    released = true
  }
}

/** Ejecuta el agente real de un caso de la demo, con datos ficticios y sin tocar la base de datos. */
export async function runDemoScenario(id: string): Promise<DemoRun> {
  const scenario = findScenario(id)
  const agent = scenario ? findAgent(scenario.agent) : undefined
  if (!scenario || !agent) throw new HttpError(404, 'Ese caso de demostración no existe')

  const llm = getLlmClient(agent.code)
  if (!llm) throw new HttpError(503, 'Los agentes de IA no están configurados en el servidor', { code: 'demo_off' })

  const release = reserve()
  const now = new Date()
  const startedAt = Date.now()
  try {
    const input = agent.parseInput(scenario.input(now), DEMO_CLOCK(now))
    const outcome = await runAgent(
      agent,
      input,
      {
        tenantId: `demo-${scenario.company}`,
        tenantName: scenario.companyName,
        currency: scenario.company === 'cabinas' ? 'USD' : 'CRC',
        timezone: DEMO_TIMEZONE,
        now,
        data: createDemoPort(scenario.company),
      },
      llm,
      { deadlineMs: config.demo.deadlineMs, maxTotalTokens: 80_000, maxToolCalls: 14 },
    )
    const durationMs = Date.now() - startedAt
    if (outcome.internalError) logger.error('fallo interno en la demo de agentes', { agent: agent.code, error: outcome.internalError })
    if (outcome.result === 'error') {
      logger.warn('la demo de un agente terminó en error', { agent: agent.code, durationMs, error: outcome.error })
      throw new HttpError(502, 'La IA no pudo completar la demostración', { code: 'demo_failed' })
    }
    logger.info('demo de agente en vivo', { agent: agent.code, result: outcome.result, durationMs, steps: outcome.steps })
    return {
      scenario: scenario.id,
      agent: agent.code,
      result: outcome.result,
      output: outcome.output,
      reviewReason: outcome.reviewReason,
      tools: outcome.tools,
      steps: outcome.steps,
      durationMs,
      tokens: outcome.usage.promptTokens + outcome.usage.completionTokens,
    }
  } finally {
    release()
  }
}
