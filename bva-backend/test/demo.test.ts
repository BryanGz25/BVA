import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { Sequelize } from 'sequelize'
import { AGENTS, FINAL_TOOL, type LlmClient, type LlmResponse } from 'bva-agents'

process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS ??= '4'
process.env.CORS_ORIGIN = 'http://localhost:5173'
process.env.AGENTS_LLM_API_KEY = ''
process.env.AGENTS_DEMO_PER_MINUTE = '50'

const { initModels } = await import('../src/models/index.js')
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')
const { setLlmClientForTests } = await import('../src/services/agentService.js')
const { DEMO_SCENARIOS, DEMO_CLOCK, findScenario } = await import('../src/services/demoScenarios.js')
const { createDemoPort, localDay } = await import('../src/services/demoData.js')

const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
initModels(sequelize)

let server: Server
let baseUrl = ''

const api = async (method: string, path: string, body?: unknown) => {
  const response = await fetch(`${baseUrl}/api${path}`, {
    method,
    headers: { 'content-type': 'application/json', origin: config.corsOrigins[0]! },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await response.text()
  return { status: response.status, body: text ? (JSON.parse(text) as Record<string, any>) : null }
}

let sequence = 0
const call = (name: string, args: unknown) => ({ id: `c${++sequence}`, type: 'function' as const, function: { name, arguments: JSON.stringify(args) } })
const reply = (...calls: ReturnType<typeof call>[]): LlmResponse => ({
  message: { content: null, tool_calls: calls },
  usage: { promptTokens: 10, completionTokens: 5, cacheHitTokens: 0 },
})

/** IA simulada del planificador: consulta los datos y entrega un plan que respeta capacidad y horarios. */
function logisticsLlm(): LlmClient {
  const fecha = String(findScenario('logistica-rutas')!.input(new Date()).fecha)
  const answers = [
    reply(call('despachos_del_dia', { fecha }), call('flota', {}), call('clima', { lugar: 'San José', dias: 3 })),
    reply(
      call(FINAL_TOOL, {
        rutas: [
          { camion: 'C-111111', conductor: 'Carlos Mora', despachos: ['501', '502', '503'], cargaKg: 1570, observaciones: 'Zona oeste' },
          { camion: 'CL-333333', conductor: 'María Fernanda Solís', despachos: ['504', '505'], cargaKg: 600, observaciones: 'Heredia' },
          { camion: 'M-222222', conductor: 'Luis Araya', despachos: ['506', '507'], cargaKg: 2150, observaciones: 'Alajuela' },
        ],
        sinAsignar: [],
        alertas: [],
        resumen: 'Tres rutas, todos los despachos asignados.',
      }),
    ),
  ]
  return { chat: async () => answers.shift() ?? reply() }
}

before(async () => {
  await sequelize.sync({ force: true })
  server = createApp({ rateLimits: { global: 10_000 } }).listen(0)
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

after(async () => {
  setLlmClientForTests(null)
  server.close()
  await sequelize.close()
})

test('los casos cubren los 10 agentes de la demo y ninguno de los excluidos', () => {
  const covered = new Set(DEMO_SCENARIOS.map((scenario) => scenario.agent))
  const excluded = ['citas', 'redes', 'multimedia', 'rag', 'cobros', 'inventario']
  assert.deepEqual([...covered].sort(), AGENTS.map((a) => a.code).filter((code) => !excluded.includes(code)).sort())
  assert.equal(new Set(DEMO_SCENARIOS.map((scenario) => scenario.id)).size, DEMO_SCENARIOS.length)
})

test('la entrada de cada caso es válida para su agente, hoy y a fin de mes', () => {
  for (const now of [new Date(), new Date('2026-12-31T23:30:00Z'), new Date('2027-01-01T05:00:00Z')]) {
    for (const scenario of DEMO_SCENARIOS) {
      const agent = AGENTS.find((a) => a.code === scenario.agent)!
      assert.doesNotThrow(() => agent.parseInput(scenario.input(now), DEMO_CLOCK(now)), `${scenario.id} (${now.toISOString()})`)
    }
  }
})

test('los datos ficticios responden lo que cada empresa de ejemplo necesita', async () => {
  const now = new Date()
  const day = (offset: number) => new Date(`${localDay(now, offset)}T00:00:00.000Z`)
  const clinic = createDemoPort('clinica')
  assert.equal((await clinic.searchCatalog('limpieza dental', 5))[0]?.name, 'Limpieza dental')
  assert.ok((await clinic.staleLeads(new Date(now.getTime() - 7 * 86_400_000), 6)).length >= 5)
  const lastMonth = await clinic.salesSummary(day(-30), day(-1))
  const thisMonth = await clinic.salesSummary(day(-30), day(0))
  assert.ok(Number(lastMonth.paidTotal) > 0 && lastMonth.orders > 0 && thisMonth.orders >= lastMonth.orders)
  assert.equal((await createDemoPort('distribuidora').dispatchesBetween(day(1), day(2))).length, 7)
  assert.ok((await createDemoPort('cabinas').occupancy(day(0), day(30))).every((p) => p.occupancy >= 0 && p.occupancy <= 100))
  assert.ok((await createDemoPort('bva').clientsHealth(day(-30), day(0))).some((c) => c.subscriptionStatus === 'past_due'))
  // Lo que una empresa no tiene responde vacío, no error.
  assert.deepEqual(await createDemoPort('bva').dispatchesBetween(day(0), day(1)), [])
})

test('el estado dice si hay IA en vivo', async () => {
  setLlmClientForTests(null)
  assert.equal((await api('GET', '/public/agent-demo')).body?.live, false)
  setLlmClientForTests(logisticsLlm())
  const status = await api('GET', '/public/agent-demo')
  assert.equal(status.body?.live, true)
  assert.ok((status.body?.scenarios as string[]).includes('logistica-rutas'))
})

test('un caso que no existe se rechaza y, sin IA, la demo avisa para mostrar los datos de prueba', async () => {
  assert.equal((await api('POST', '/public/agent-demo/run', { scenario: 'inventario-alertas' })).status, 400)
  assert.equal((await api('POST', '/public/agent-demo/run', {})).status, 400)
  setLlmClientForTests(null)
  const off = await api('POST', '/public/agent-demo/run', { scenario: 'logistica-rutas' })
  assert.equal(off.status, 503)
  assert.equal(off.body?.code, 'demo_off')
})

test('el planificador corre completo con los datos ficticios, sin base de datos ni sesión', async () => {
  setLlmClientForTests(logisticsLlm())
  const response = await api('POST', '/public/agent-demo/run', { scenario: 'logistica-rutas' })
  assert.equal(response.status, 200)
  const run = response.body!.run as Record<string, any>
  assert.ok(['ok', 'revisar'].includes(run.result), `resultado: ${run.result}`)
  assert.equal(run.output.rutas.length, 3)
  assert.deepEqual(run.output.sinAsignar, [])
  assert.deepEqual(run.tools.map((t: { name: string }) => t.name), ['despachos_del_dia', 'flota', 'clima', FINAL_TOOL])
  // La lluvia pronosticada para mañana y el despacho sin peso salen como alertas calculadas en código.
  assert.ok((run.output.alertas as string[]).some((alert) => /lluvia/i.test(alert)))
  assert.ok((run.output.alertas as string[]).some((alert) => /Sin peso/i.test(alert)))
})

test('si la IA falla, la demo responde error y no deja la ejecución a medias', async () => {
  setLlmClientForTests({ chat: async () => { throw new Error('saturado') } })
  const failed = await api('POST', '/public/agent-demo/run', { scenario: 'logistica-rutas' })
  assert.ok(failed.status === 502 || failed.status === 503, `estado ${failed.status}`)
  // Los cupos simultáneos se devolvieron: la siguiente ejecución sí corre.
  setLlmClientForTests(logisticsLlm())
  assert.equal((await api('POST', '/public/agent-demo/run', { scenario: 'logistica-rutas' })).status, 200)
})
