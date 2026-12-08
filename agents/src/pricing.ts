import { AGENTS } from './catalog/index.js'
import { FINAL_TOOL, systemPrompt } from './core/runner.js'
import type { AgentContext, AgentDefinition } from './core/types.js'

/**
 * Estimador de costos por agente. Mide el tamaño real de las instrucciones, las herramientas y
 * el esquema de salida de cada agente, le suma un perfil de uso típico de una pyme y aplica las
 * tarifas del proveedor. Sirve para fijar precios; el costo real queda en la bitácora
 * (agent_runs.prompt_tokens, cache_hit_tokens y completion_tokens) para recalibrar.
 */

type Rate = { miss: number; hit: number; output: number }
const flat = (rate: Rate) => Object.freeze({ peak: rate, offPeak: rate })

/**
 * Tarifas en USD por millón de tokens (`hit` = entrada que sale de la caché; la salida incluye el razonamiento).
 * - DeepSeek: https://api-docs.deepseek.com/quick_start/pricing (noviembre 2026), con hora pico y normal.
 * - Gemini, nivel de pago estándar: https://ai.google.dev/gemini-api/docs/pricing (08/12/2026), sin hora pico.
 *   gemini-3.6-flash cuesta la mitad hasta el 31/12/2026; aquí va la tarifa desde el 01/01/2027, por prudencia.
 */
export const PROVIDER_PRICES = Object.freeze({
  'deepseek-flash': { peak: { miss: 0.3, hit: 0.006, output: 1.2 }, offPeak: { miss: 0.15, hit: 0.003, output: 0.6 } },
  'deepseek-v4-pro': { peak: { miss: 1.32, hit: 0.044, output: 3.96 }, offPeak: { miss: 0.66, hit: 0.022, output: 1.98 } },
  'gemini-3.5-flash-lite': flat({ miss: 0.3, hit: 0.03, output: 2.5 }),
  'gemini-3.6-flash': flat({ miss: 1.5, hit: 0.15, output: 7.5 }),
  'gemini-4-carbon': flat({ miss: 4, hit: 0.2, output: 20 }),
})
export type PricedModel = keyof typeof PROVIDER_PRICES

const isPriced = (model: string): model is PricedModel => Object.hasOwn(PROVIDER_PRICES, model)

/** El modelo más caro de la tabla: se usa para uno sin tarifa conocida, así el costo nunca se subestima. */
const PRICIEST: PricedModel = (Object.keys(PROVIDER_PRICES) as PricedModel[]).reduce((a, b) =>
  PROVIDER_PRICES[b].peak.output > PROVIDER_PRICES[a].peak.output ? b : a,
)

/** ¿Hay tarifa para este modelo? Sirve para avisar de un modelo configurado sin precio. */
export const hasPrice = (model: string): boolean => isPriced(model)

/** Caracteres por token: el español con JSON rinde ~3,5; se usa 3,2 para no quedarse corto. */
const CHARS_PER_TOKEN = 3.2
/** Tokens que gasta la IA en cada llamada a herramienta (nombre y argumentos). */
const TOOL_CALL_TOKENS = 60

/** Uso típico por ejecución: llamadas a la IA, datos que devuelven las herramientas y tamaño de la respuesta. */
export type UsageProfile = {
  /** Tokens de la entrada típica (un correo real pesa más que el ejemplo). */
  input: number
  /** Llamadas a la IA en un caso normal (consultas + entrega). */
  calls: number
  /** Tokens que devuelven las herramientas en total. */
  toolData: number
  /** Tokens del resultado final. */
  final: number
  /** Ejecuciones al mes de una pyme típica. */
  runsPerMonth: number
}

export const USAGE_PROFILES: Record<string, UsageProfile> = {
  facturas: { input: 900, calls: 2, toolData: 60, final: 500, runsPerMonth: 300 },
  rag: { input: 40, calls: 2, toolData: 600, final: 250, runsPerMonth: 1_500 },
  multimedia: { input: 60, calls: 2, toolData: 600, final: 500, runsPerMonth: 40 },
  contable: { input: 40, calls: 2, toolData: 200, final: 400, runsPerMonth: 10 },
  rrhh: { input: 80, calls: 2, toolData: 300, final: 600, runsPerMonth: 30 },
  atencion: { input: 100, calls: 3, toolData: 900, final: 250, runsPerMonth: 1_500 },
  analista: { input: 60, calls: 3, toolData: 900, final: 600, runsPerMonth: 20 },
  cumplimiento: { input: 80, calls: 2, toolData: 120, final: 600, runsPerMonth: 10 },
  redes: { input: 50, calls: 2, toolData: 600, final: 900, runsPerMonth: 12 },
  citas: { input: 20, calls: 2, toolData: 2_500, final: 1_800, runsPerMonth: 30 },
  ventas: { input: 20, calls: 2, toolData: 1_500, final: 1_500, runsPerMonth: 30 },
  inventario: { input: 30, calls: 2, toolData: 4_000, final: 600, runsPerMonth: 30 },
  reservas: { input: 40, calls: 2, toolData: 900, final: 700, runsPerMonth: 8 },
  logistica: { input: 30, calls: 3, toolData: 3_500, final: 1_200, runsPerMonth: 26 },
  cobros: { input: 20, calls: 3, toolData: 2_000, final: 2_000, runsPerMonth: 8 },
  seguimiento: { input: 20, calls: 2, toolData: 4_000, final: 1_500, runsPerMonth: 30 },
}

/**
 * Propuesta de licencia mensual (CRC) con ejecuciones incluidas. Es una propuesta comercial de
 * valor para la pyme, no un costo: BVA la confirma y la guarda en `agents.monthly_license`.
 */
/** Atención y rag incluyen el uso típico (08/12/2026, al pasar a Gemini): el resto se vende en paquetes extra. */
export const LICENSE_PROPOSAL: Record<string, { monthlyCRC: number; includedRuns: number }> = {
  facturas: { monthlyCRC: 19_900, includedRuns: 500 },
  rag: { monthlyCRC: 14_900, includedRuns: 1_000 },
  multimedia: { monthlyCRC: 14_900, includedRuns: 100 },
  contable: { monthlyCRC: 17_900, includedRuns: 60 },
  rrhh: { monthlyCRC: 12_900, includedRuns: 100 },
  atencion: { monthlyCRC: 24_900, includedRuns: 1_500 },
  analista: { monthlyCRC: 19_900, includedRuns: 100 },
  cumplimiento: { monthlyCRC: 12_900, includedRuns: 50 },
  redes: { monthlyCRC: 14_900, includedRuns: 60 },
  citas: { monthlyCRC: 14_900, includedRuns: 90 },
  ventas: { monthlyCRC: 14_900, includedRuns: 90 },
  inventario: { monthlyCRC: 14_900, includedRuns: 90 },
  reservas: { monthlyCRC: 14_900, includedRuns: 60 },
  logistica: { monthlyCRC: 24_900, includedRuns: 90 },
  cobros: { monthlyCRC: 14_900, includedRuns: 60 },
  seguimiento: { monthlyCRC: 0, includedRuns: 0 },
}

export type TokenUsage = { miss: number; hit: number; output: number }

export type AgentCostEstimate = {
  code: string
  name: string
  /** Tokens fijos por llamada: instrucciones + herramientas + esquema de salida (medidos). */
  baseTokens: number
  typical: TokenUsage & { total: number; usd: number; crc: number }
  /** Peor caso razonable: dos correcciones y el doble de datos. */
  max: TokenUsage & { total: number; usd: number; crc: number }
  monthly: { runs: number; tokens: number; usd: number; crc: number }
  license: { monthlyCRC: number; includedRuns: number; aiCostAtQuotaCRC: number; aiShare: number }
}

const tokens = (text: string) => Math.ceil(text.length / CHARS_PER_TOKEN)

/** Contexto ficticio solo para medir el largo de las instrucciones. */
const sampleContext: AgentContext = {
  tenantId: '0',
  tenantName: 'Distribuidora Ejemplo de Costa Rica S.A.',
  currency: 'CRC',
  timezone: 'America/Costa_Rica',
  now: new Date('2026-11-24T15:00:00Z'),
  data: {} as AgentContext['data'],
}

/** Tokens fijos que viajan en cada llamada a la IA. */
export function baseTokens(agent: AgentDefinition): number {
  const toolSchemas = JSON.stringify([
    ...agent.tools.map((t) => ({ type: 'function', function: { name: t.name, description: t.description, parameters: t.parameters } })),
    { type: 'function', function: { name: FINAL_TOOL, description: 'Entrega el resultado final de la tarea. Termina la ejecución.', parameters: agent.output } },
  ])
  return tokens(systemPrompt(agent, sampleContext)) + tokens(toolSchemas) + 30
}

/**
 * Simula una ejecución: cada llamada reenvía todo el contexto. Desde la segunda llamada, el prefijo
 * ya enviado sale de la caché del proveedor (DeepSeek la aplica sola), así que se cobra como "hit".
 */
function simulate(base: number, p: UsageProfile, calls: number, toolData: number, final: number): TokenUsage {
  const usage: TokenUsage = { miss: 0, hit: 0, output: 0 }
  const dataPerCall = calls > 1 ? toolData / (calls - 1) : 0
  let history = 0
  for (let i = 1; i <= calls; i++) {
    const context = base + p.input + history
    const previous = i === 1 ? 0 : base + p.input + history - (dataPerCall + TOOL_CALL_TOKENS)
    usage.hit += Math.max(0, previous)
    usage.miss += context - Math.max(0, previous)
    const out = i === calls ? final : TOOL_CALL_TOKENS
    usage.output += out
    history += out + (i < calls ? dataPerCall : 0)
  }
  return { miss: Math.round(usage.miss), hit: Math.round(usage.hit), output: Math.round(usage.output) }
}

/** Costo en USD. Un modelo sin tarifa en la tabla se cobra como el más caro, para no subestimar. */
export function costUsd(usage: TokenUsage, model: string = 'deepseek-flash', peak = true): number {
  const price = PROVIDER_PRICES[isPriced(model) ? model : PRICIEST][peak ? 'peak' : 'offPeak']
  return (usage.miss * price.miss + usage.hit * price.hit + usage.output * price.output) / 1_000_000
}

/**
 * Estima cada agente. Por prudencia usa la tarifa de hora pico (el doble de la normal).
 * `crcPerUsd`: tipo de cambio de venta del BCCR.
 * `model`: un modelo para todos, o una función que da el modelo de cada agente (por ejemplo, según su nivel).
 */
export function estimateCosts(crcPerUsd: number, model: string | ((code: string) => string) = 'deepseek-flash'): AgentCostEstimate[] {
  return AGENTS.map((agent) => {
    const modelOf = typeof model === 'function' ? model(agent.code) : model
    const p = USAGE_PROFILES[agent.code]
    const base = baseTokens(agent)
    const typicalUsage = simulate(base, p, p.calls, p.toolData, p.final)
    const maxUsage = simulate(base, p, p.calls + 2, p.toolData * 2, p.final * 2)
    const price = (u: TokenUsage) => {
      const usd = costUsd(u, modelOf, true)
      return { ...u, total: u.miss + u.hit + u.output, usd, crc: usd * crcPerUsd }
    }
    const typical = price(typicalUsage)
    const max = price(maxUsage)
    const license = LICENSE_PROPOSAL[agent.code]
    const aiCostAtQuotaCRC = max.crc * license.includedRuns
    return {
      code: agent.code,
      name: agent.name,
      baseTokens: base,
      typical,
      max,
      monthly: { runs: p.runsPerMonth, tokens: typical.total * p.runsPerMonth, usd: typical.usd * p.runsPerMonth, crc: typical.crc * p.runsPerMonth },
      license: { ...license, aiCostAtQuotaCRC, aiShare: license.monthlyCRC ? aiCostAtQuotaCRC / license.monthlyCRC : 0 },
    }
  })
}
