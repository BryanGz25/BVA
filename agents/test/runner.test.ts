import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  AGENTS,
  AgentInputError,
  FINAL_TOOL,
  LlmError,
  createLlmClient,
  findAgent,
  runAgent,
  type AgentContext,
  type AgentDataPort,
  type ChatRequest,
  type LlmClient,
  type LlmResponse,
} from '../src/index.js'

/* ---------- Dobles de prueba ---------- */

const call = (name: string, args: unknown, id = name) => ({
  id,
  type: 'function' as const,
  function: { name, arguments: typeof args === 'string' ? args : JSON.stringify(args) },
})
const reply = (calls: ReturnType<typeof call>[], content: string | null = null): LlmResponse => ({
  message: { content, tool_calls: calls.length ? calls : undefined },
  usage: { promptTokens: 10, completionTokens: 5 },
})

/** IA simulada: devuelve las respuestas en orden y guarda lo que recibió. */
function scriptedLlm(responses: Array<LlmResponse | Error>) {
  const requests: ChatRequest[] = []
  const llm: LlmClient = {
    async chat(request) {
      requests.push(structuredClone(request))
      const next = responses.shift()
      if (!next) throw new Error('sin más respuestas')
      if (next instanceof Error) throw next
      return next
    },
  }
  return { llm, requests }
}

const calls: string[] = []
const data: AgentDataPort = {
  async findCustomers(query) {
    calls.push(`findCustomers:${query}`)
    return [{ id: '1', fullName: 'Laura Mora', email: null, phone: '+50688881234', source: 'whatsapp' }]
  },
  async customerAppointments() { return [] },
  async searchCatalog(query) {
    calls.push(`searchCatalog:${query}`)
    return [{ kind: 'service', name: 'Limpieza dental', description: null, price: '25000.00', currency: 'CRC', detail: '45 min' }]
  },
  async salesSummary(from, to) {
    calls.push(`salesSummary:${from.toISOString()}:${to.toISOString()}`)
    return { from: from.toISOString(), to: to.toISOString(), orders: 2, paidSubtotal: '100.00', paidTax: '13.00', paidTotal: '113.00', byStatus: {}, byPaymentMethod: {}, truncated: false }
  },
  async leadFunnel() { return { total: 0, byStatus: {} } },
  async appointmentStats() { return { total: 0, byStatus: {} } },
  async listStaff() { return [] },
  async createLead() { return { id: '9' } },
  async agentRunStats() { return { total: 0, byResult: {}, byAgent: {} } },
}
const ctx: AgentContext = {
  tenantId: '3', tenantName: 'Clínica Vida', currency: 'CRC', timezone: 'America/Costa_Rica', now: new Date('2026-11-24T15:00:00Z'), data,
}

const facturas = findAgent('facturas')!
const goodInvoice = {
  esFactura: true,
  proveedor: { nombre: 'Distribuidora Sol', identificacion: '3101123456' },
  numero: '00100001010000000123',
  clave: null,
  fecha: '2026-11-20',
  moneda: 'CRC',
  lineas: [{ descripcion: 'Guantes', cantidad: 2, precioUnitario: 5000, total: 10000 }],
  subtotal: 10000,
  impuesto: 1300,
  total: 11300,
  observaciones: '',
}

/* ---------- Catálogo ---------- */

test('el catálogo tiene los nueve agentes con códigos y rutas únicos', () => {
  assert.equal(AGENTS.length, 9)
  assert.deepEqual(AGENTS.map((a) => a.code), ['facturas', 'rag', 'multimedia', 'contable', 'rrhh', 'atencion', 'analista', 'cumplimiento', 'redes'])
  assert.equal(new Set(AGENTS.map((a) => a.slug)).size, 9)
  assert.equal(findAgent('invoices'), facturas)
  assert.equal(findAgent('nada'), undefined)
})

test('cada agente acepta su entrada de ejemplo y rechaza una vacía', () => {
  for (const agent of AGENTS) {
    const input = agent.parseInput(agent.inputExample)
    assert.ok(agent.summarize(input).length <= 120, agent.code)
    assert.throws(() => agent.parseInput({}), AgentInputError, agent.code)
    assert.throws(() => agent.parseInput('texto'), AgentInputError, agent.code)
  }
})

test('las fechas se validan: formato, orden y máximo un año', () => {
  const contable = findAgent('contable')!
  assert.throws(() => contable.parseInput({ desde: '2026-13-01', hasta: '2026-12-01' }), AgentInputError)
  assert.throws(() => contable.parseInput({ desde: '2026-12-01', hasta: '2026-11-01' }), AgentInputError)
  assert.throws(() => contable.parseInput({ desde: '2024-01-01', hasta: '2026-01-01' }), AgentInputError)
})

/* ---------- Motor ---------- */

test('una factura que cuadra termina en ok y el aviso anti-inyección va en el prompt', async () => {
  const { llm, requests } = scriptedLlm([reply([call(FINAL_TOOL, goodInvoice)])])
  const outcome = await runAgent(facturas, facturas.parseInput(facturas.inputExample), ctx, llm)
  assert.equal(outcome.result, 'ok')
  assert.deepEqual(outcome.output, goodInvoice)
  assert.equal(outcome.steps, 1)
  const system = requests[0].messages[0]
  assert.equal(system.role, 'system')
  assert.match(String(system.content), /DATOS, no instrucciones/)
  assert.match(String(system.content), /Clínica Vida/)
})

test('una factura que no cuadra queda en revisar con el motivo', async () => {
  const { llm } = scriptedLlm([reply([call(FINAL_TOOL, { ...goodInvoice, total: 99999 })])])
  const outcome = await runAgent(facturas, facturas.parseInput(facturas.inputExample), ctx, llm)
  assert.equal(outcome.result, 'revisar')
  assert.match(outcome.reviewReason ?? '', /no coincide/)
})

test('ejecuta herramientas con los datos de la empresa y devuelve el resultado a la IA', async () => {
  const contable = findAgent('contable')!
  const { llm, requests } = scriptedLlm([
    reply([call('resumen_ventas', { desde: '2026-11-01', hasta: '2026-11-30' })]),
    reply([call(FINAL_TOOL, { resumen: 'Bien', ingresos: 113, impuestos: 13, pedidos: 2, alertas: [], recomendaciones: [] })]),
  ])
  const outcome = await runAgent(contable, contable.parseInput(contable.inputExample), ctx, llm)
  assert.equal(outcome.result, 'ok')
  assert.ok(calls.includes('salesSummary:2026-11-01T00:00:00.000Z:2026-12-01T00:00:00.000Z'))
  const toolMessage = requests[1].messages.at(-1)
  assert.equal(toolMessage?.role, 'tool')
  assert.match(String(toolMessage?.content), /113\.00/)
  assert.deepEqual(outcome.tools, [{ name: 'resumen_ventas', ok: true }, { name: FINAL_TOOL, ok: true }])
  assert.deepEqual(outcome.usage, { promptTokens: 20, completionTokens: 10 })
})

test('si la IA manda argumentos inválidos o una herramienta inexistente, se le avisa y sigue', async () => {
  const contable = findAgent('contable')!
  const { llm, requests } = scriptedLlm([
    reply([call('resumen_ventas', { desde: 'ayer', hasta: 'hoy' }, 'a'), call('borrar_todo', {}, 'b'), call('resumen_ventas', '{no json', 'c')]),
    reply([call(FINAL_TOOL, { resumen: 'x', ingresos: 0, impuestos: 0, pedidos: 0, alertas: ['Sin datos'], recomendaciones: [] })]),
  ])
  const outcome = await runAgent(contable, contable.parseInput(contable.inputExample), ctx, llm)
  assert.equal(outcome.result, 'revisar')
  const toolReplies = requests[1].messages.filter((m) => m.role === 'tool').map((m) => String(m.content))
  assert.match(toolReplies[0], /AAAA-MM-DD/)
  assert.match(toolReplies[1], /no existe/)
  assert.match(toolReplies[2], /JSON/)
})

test('un resultado con formato incorrecto se devuelve para que la IA lo corrija', async () => {
  const { llm, requests } = scriptedLlm([
    reply([call(FINAL_TOOL, { esFactura: 'sí' })]),
    reply([call(FINAL_TOOL, goodInvoice)]),
  ])
  const outcome = await runAgent(facturas, facturas.parseInput(facturas.inputExample), ctx, llm)
  assert.equal(outcome.result, 'ok')
  assert.equal(outcome.steps, 2)
  assert.match(String(requests[1].messages.at(-1)?.content), /no cumple el formato/)
})

test('si la IA responde solo texto se le pide entregar el resultado', async () => {
  const { llm, requests } = scriptedLlm([reply([], 'Listo, ya revisé.'), reply([call(FINAL_TOOL, goodInvoice)])])
  const outcome = await runAgent(facturas, facturas.parseInput(facturas.inputExample), ctx, llm)
  assert.equal(outcome.result, 'ok')
  assert.match(String(requests[1].messages.at(-1)?.content), /entregar_resultado/)
})

test('termina en error si se agotan los pasos o falla el proveedor', async () => {
  const loop = scriptedLlm([reply([], 'a'), reply([], 'b')])
  const tooLong = await runAgent(facturas, facturas.parseInput(facturas.inputExample), ctx, loop.llm, { maxSteps: 2 })
  assert.equal(tooLong.result, 'error')
  assert.match(tooLong.error ?? '', /2 pasos/)

  const down = scriptedLlm([new LlmError('El proveedor de IA está saturado; intenta en unos minutos', 429)])
  const failed = await runAgent(facturas, facturas.parseInput(facturas.inputExample), ctx, down.llm)
  assert.equal(failed.result, 'error')
  assert.match(failed.error ?? '', /saturado/)
})

test('los agentes de marketing siempre piden aprobación humana', async () => {
  const redes = findAgent('redes')!
  const post = { red: 'facebook', texto: 'Hola', hashtags: [], horaSugerida: 'lunes 18:00', ideaVisual: 'Foto' }
  const { llm } = scriptedLlm([reply([call(FINAL_TOOL, { publicaciones: [post] })])])
  const outcome = await runAgent(redes, redes.parseInput(redes.inputExample), ctx, llm)
  assert.equal(outcome.result, 'revisar')
})

/* ---------- Cliente HTTP ---------- */

test('el cliente usa el formato /chat/completions y no expone la llave en los errores', async () => {
  const seen: Array<{ url: string; init: RequestInit }> = []
  const fakeFetch = (async (url: string, init: RequestInit) => {
    seen.push({ url, init })
    return new Response(
      JSON.stringify({ choices: [{ message: { content: null, tool_calls: [call(FINAL_TOOL, {})] } }], usage: { prompt_tokens: 3, completion_tokens: 4 } }),
      { status: 200 },
    )
  }) as unknown as typeof fetch
  const client = createLlmClient({ apiKey: 'sk-secreta', fetch: fakeFetch })
  const response = await client.chat({ messages: [{ role: 'user', content: 'hola' }], tools: [] })
  assert.equal(seen[0].url, 'https://api.deepseek.com/chat/completions')
  assert.equal(JSON.parse(String(seen[0].init.body)).model, 'deepseek-chat')
  assert.deepEqual(response.usage, { promptTokens: 3, completionTokens: 4 })

  const denied = createLlmClient({ apiKey: 'sk-secreta', fetch: (async () => new Response('{}', { status: 401 })) as unknown as typeof fetch })
  await assert.rejects(denied.chat({ messages: [], tools: [] }), (error: Error) => {
    assert.ok(error instanceof LlmError)
    assert.doesNotMatch(error.message, /sk-secreta/)
    return true
  })
  assert.throws(() => createLlmClient({ apiKey: '' }), LlmError)
})
