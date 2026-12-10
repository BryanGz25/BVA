/**
 * Medición real del proveedor de IA con datos sintéticos (nunca datos de clientes): latencia, tasa de
 * fallos, tokens y costo por ejecución, y el margen de la licencia con la cuota llena.
 * Sirve para decidir modelo, cuota o precio con cifras medidas y no estimadas (npm run costs).
 *
 *   AGENTS_LLM_API_KEY=… AGENTS_LLM_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai \
 *   AGENTS_LLM_THINKING=omit npm run bench -- atencion rag --runs 10
 *
 *   --runs N        ejecuciones por agente (por defecto 5)
 *   --model M       fuerza un modelo para todos (si no, el de su nivel: AGENTS_LLM_MODEL_*)
 *   --rate R        colones por USD (por defecto 450)
 *   --todos         los agentes con entrada sintética de abajo
 *
 * Gasta saldo real del proveedor. Imprime una tabla en Markdown para pegar en la documentación.
 */
import { AGENTS, LICENSE_PROPOSAL, costUsd, createLlmClient, runAgent, tierOf, type AgentInput, type LlmConfig, type ModelTier } from '../src/index.js'
import { ctx } from '../test/fixtures.js'

/** Entradas sintéticas, como las enviaría el panel. Los datos de la empresa salen de test/fixtures.ts. */
const SAMPLES: Record<string, AgentInput[]> = {
  atencion: [
    { mensaje: 'Hola, ¿cuánto cuesta una limpieza dental y tienen espacio el viernes?', canal: 'whatsapp' },
    { mensaje: 'Quiero sacar una cita para mi hija, soy Laura Mora', canal: 'web', contacto: { nombre: 'Laura Mora', telefono: '+506 8888 1234' } },
    { mensaje: 'Me cobraron dos veces la última consulta, necesito que me ayuden', canal: 'correo' },
  ],
  rag: [
    { pregunta: '¿Cuánto cuesta una limpieza dental y cuánto dura?' },
    { pregunta: '¿Qué servicios ofrecen y a qué precio?' },
  ],
  analista: [{ pregunta: '¿Cómo nos fue este mes?', desde: '2026-11-01', hasta: '2026-11-24' }],
  cobros: [{ diasPorVencer: 5, limite: 20 }],
  citas: [{ fecha: '2026-11-25', canal: 'whatsapp' }],
  inventario: [{ dias: 30, diasCobertura: 15 }],
  ventas: [{ diasSinMovimiento: 7, limite: 10 }],
  facturas: [{ correo: 'Adjunto factura 00100001010000000123 de Distribuidora Sur S.A., cédula 3101123456, por ₡56.500 con IVA, emitida el 20/11/2026.', remitente: 'facturacion@distribuidorasur.cr' }],
}

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`)
  return i > -1 ? process.argv[i + 1] : undefined
}

const apiKey = process.env.AGENTS_LLM_API_KEY ?? ''
if (!apiKey) {
  console.error('Falta AGENTS_LLM_API_KEY. Esta medición llama al proveedor real.')
  process.exit(2)
}
const runs = Math.max(1, Number(arg('runs') ?? 5))
const rate = Number(arg('rate') ?? 450)
const forced = arg('model')
const flags = new Set(['runs', 'model', 'rate'].map((f) => process.argv.indexOf(`--${f}`) + 1).filter((i) => i > 0))
const named = process.argv.slice(2).filter((a, i) => !a.startsWith('--') && !flags.has(i + 2))
const codes = process.argv.includes('--todos') ? Object.keys(SAMPLES) : named
if (!codes.length) {
  console.error(`Indique agentes (${Object.keys(SAMPLES).join(', ')}) o --todos.`)
  process.exit(2)
}

const TIER_MODELS: Record<ModelTier, string> = {
  light: process.env.AGENTS_LLM_MODEL_LIGHT || 'gemini-3.5-flash-lite',
  standard: process.env.AGENTS_LLM_MODEL || 'gemini-3.6-flash',
  advanced: process.env.AGENTS_LLM_MODEL_ADVANCED || 'gemini-3.6-flash',
}

const percentile = (values: number[], p: number) => {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))] ?? 0
}
const crc = (n: number) => `₡${n.toLocaleString('es-CR', { maximumFractionDigits: 2 })}`

console.log(`Medición: ${runs} ejecuciones por agente · ₡${rate}/USD · ${new Date().toISOString()}`)
console.log('')
console.log('| Agente | Modelo | Ejecuciones | Fallos | Revisar | Latencia p50 / p95 | Tokens prom. | Costo prom. | Costo con cuota llena | % del precio |')
console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |')

for (const code of codes) {
  const agent = AGENTS.find((a) => a.code === code)
  const samples = SAMPLES[code]
  if (!agent || !samples) {
    console.error(`Sin agente o sin entrada sintética para «${code}».`)
    continue
  }
  const model = forced ?? TIER_MODELS[tierOf(code)]
  const llm = createLlmClient({
    apiKey,
    baseUrl: process.env.AGENTS_LLM_BASE_URL || undefined,
    model,
    thinking: (process.env.AGENTS_LLM_THINKING as LlmConfig['thinking']) || undefined,
  })
  const latencies: number[] = []
  const costs: number[] = []
  const tokens: number[] = []
  const errors: string[] = []
  let review = 0
  for (let i = 0; i < runs; i++) {
    const started = performance.now()
    const outcome = await runAgent(agent, samples[i % samples.length]!, { ...ctx, now: new Date() }, llm)
    latencies.push(performance.now() - started)
    const { promptTokens, completionTokens, cacheHitTokens } = outcome.usage
    tokens.push(promptTokens + completionTokens)
    costs.push(costUsd({ miss: promptTokens - cacheHitTokens, hit: cacheHitTokens, output: completionTokens }, model, true) * rate)
    if (outcome.result === 'error') errors.push(outcome.error ?? 'error')
    if (outcome.result === 'revisar') review++
  }
  const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
  const license = LICENSE_PROPOSAL[code]
  const atQuota = license ? avg(costs) * license.includedRuns : 0
  const share = license?.monthlyCRC ? `${((atQuota / license.monthlyCRC) * 100).toFixed(1)} %` : '—'
  console.log(
    `| ${agent.name} (\`${code}\`) | ${model} | ${runs} | ${errors.length} (${((errors.length / runs) * 100).toFixed(0)} %) | ${review} | ` +
      `${(percentile(latencies, 50) / 1000).toFixed(1)} s / ${(percentile(latencies, 95) / 1000).toFixed(1)} s | ${Math.round(avg(tokens))} | ` +
      `${crc(avg(costs))} | ${license ? crc(atQuota) : '—'} | ${share} |`,
  )
  for (const e of new Set(errors)) console.error(`  ${code}: ${e}`)
}
console.log('')
console.log('Meta de margen: el costo de IA con la cuota llena no debe pasar del 15 % del precio de la licencia.')
