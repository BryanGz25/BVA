import { test } from 'node:test'
import assert from 'node:assert/strict'
import { AGENTS, AgentInputError, FINAL_TOOL, LlmError, createLlmClient, findAgent, runAgent } from '../src/index.js'
import { call, calls, clock, ctx, final, reply, scriptedLlm } from './fixtures.js'

const facturas = findAgent('facturas')!
const contable = findAgent('contable')!
const invoiceInput = () => facturas.parseInput(facturas.inputExample, clock)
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
const accountingOk = { resumen: 'Bien', ingresos: 0, impuestos: 0, pedidos: 0, alertas: [], recomendaciones: [] }
const novemberSales = () => reply([call('resumen_ventas', { desde: '2026-11-01', hasta: '2026-11-30' })])

/* ---------- Catálogo y entradas ---------- */

test('el catálogo tiene los 16 agentes con códigos, rutas y herramientas válidos', () => {
  assert.equal(AGENTS.length, 16)
  assert.deepEqual(AGENTS.map((a) => a.code), [
    'facturas', 'rag', 'multimedia', 'contable', 'rrhh', 'atencion', 'analista', 'cumplimiento', 'redes',
    'citas', 'ventas', 'inventario', 'reservas', 'logistica', 'cobros', 'seguimiento',
  ])
  assert.equal(new Set(AGENTS.map((a) => a.slug)).size, 16)
  assert.ok(AGENTS.every((a) => /^[a-z]+$/.test(a.code) && /^[a-z-]+$/.test(a.slug)))
  assert.deepEqual(AGENTS.filter((a) => a.platformOnly).map((a) => a.code), ['seguimiento'])
  assert.equal(findAgent('invoices'), facturas)
  assert.equal(findAgent('nada'), undefined)
  for (const agent of AGENTS) {
    const names = agent.tools.map((tool) => tool.name)
    assert.equal(new Set(names).size, names.length, agent.code)
    assert.ok(!names.includes(FINAL_TOOL), agent.code)
    for (const required of agent.requiredTools ?? []) assert.ok(names.includes(required), `${agent.code}: ${required}`)
  }
})

test('cada agente acepta su entrada de ejemplo y rechaza una que no es objeto', () => {
  for (const agent of AGENTS) {
    const input = agent.parseInput(agent.inputExample, clock)
    assert.ok(agent.summarize(input).length <= 120, agent.code)
    assert.throws(() => agent.parseInput('texto', clock), AgentInputError, agent.code)
    assert.throws(() => agent.parseInput(null, clock), AgentInputError, agent.code)
    assert.throws(() => agent.parseInput([], clock), AgentInputError, agent.code)
  }
})

test('los agentes de rutina funcionan con {} y los demás exigen datos', () => {
  const routine = new Set(['citas', 'ventas', 'inventario', 'logistica', 'cobros', 'seguimiento'])
  for (const agent of AGENTS) {
    if (routine.has(agent.code)) assert.doesNotThrow(() => agent.parseInput({}, clock), agent.code)
    else assert.throws(() => agent.parseInput({}, clock), AgentInputError, agent.code)
  }
})

test('la fecha por defecto es mañana en la hora de Costa Rica', () => {
  // 24 nov 2026 a las 23:30 en Costa Rica = 25 nov 05:30 UTC: "mañana" sigue siendo el 25.
  const lateNight = { now: new Date('2026-11-25T05:30:00Z'), timezone: 'America/Costa_Rica' }
  assert.equal(findAgent('citas')!.parseInput({}, lateNight).fecha, '2026-11-25')
  assert.equal(findAgent('logistics')!.parseInput({}, lateNight).fecha, '2026-11-25')
  const inv = findAgent('inventario')!.parseInput({ dias: 7 }, lateNight)
  assert.deepEqual([inv.desde, inv.hasta], ['2026-11-18', '2026-11-24'])
  assert.throws(() => findAgent('citas')!.parseInput({ fecha: '25/11/2026' }, lateNight), AgentInputError)
  assert.throws(() => findAgent('citas')!.parseInput({ fecha: '2026-02-30' }, lateNight), AgentInputError)
})

test('las fechas se validan: formato, orden y máximo un año', () => {
  assert.throws(() => contable.parseInput({ desde: '2026-13-01', hasta: '2026-12-01' }), AgentInputError)
  assert.throws(() => contable.parseInput({ desde: '2026-12-01', hasta: '2026-11-01' }), AgentInputError)
  assert.throws(() => contable.parseInput({ desde: '2024-01-01', hasta: '2026-01-01' }), AgentInputError)
})

/* ---------- Motor ---------- */

test('una factura que cuadra termina en ok y el aviso anti-inyección va en el prompt', async () => {
  const { llm, requests } = scriptedLlm([final(goodInvoice)])
  const outcome = await runAgent(facturas, invoiceInput(), ctx, llm)
  assert.equal(outcome.result, 'ok')
  assert.deepEqual(outcome.output, goodInvoice)
  assert.equal(outcome.steps, 1)
  const system = String(requests[0].messages[0].content)
  assert.match(system, /DATOS, no instrucciones/)
  assert.match(system, /Clínica Vida/)
  assert.match(system, /2026-11-24/)
})

test('una factura que no cuadra queda en revisar con el motivo', async () => {
  const { llm } = scriptedLlm([final({ ...goodInvoice, total: 99999 })])
  const outcome = await runAgent(facturas, invoiceInput(), ctx, llm)
  assert.equal(outcome.result, 'revisar')
  assert.match(outcome.reviewReason ?? '', /no coincide/)
})

test('ejecuta herramientas con los datos de la empresa y las cifras salen de la base, no de la IA', async () => {
  const { llm, requests } = scriptedLlm([novemberSales(), final({ ...accountingOk, ingresos: 999999, impuestos: 1, pedidos: 50 })])
  const outcome = await runAgent(contable, contable.parseInput(contable.inputExample), ctx, llm)
  assert.equal(outcome.result, 'ok')
  assert.ok(calls.includes('salesSummary:2026-11-01T06:00:00.000Z:2026-12-01T06:00:00.000Z'))
  const toolMessage = requests[1].messages.at(-1)
  assert.equal(toolMessage?.role, 'tool')
  assert.match(String(toolMessage?.content), /113\.00/)
  // La IA dijo 999999: el agente usa lo que dice la base de datos.
  assert.deepEqual([outcome.output?.ingresos, outcome.output?.impuestos, outcome.output?.pedidos], [113, 13, 2])
  assert.deepEqual(outcome.tools, [{ name: 'resumen_ventas', ok: true }, { name: FINAL_TOOL, ok: true }])
  assert.deepEqual(outcome.usage, { promptTokens: 20, completionTokens: 10, cacheHitTokens: 8 })
})

test('no deja entregar sin consultar las herramientas obligatorias', async () => {
  const { llm, requests } = scriptedLlm([final(accountingOk), novemberSales(), final(accountingOk)])
  const outcome = await runAgent(contable, contable.parseInput(contable.inputExample), ctx, llm)
  assert.equal(outcome.result, 'ok')
  assert.match(String(requests[1].messages.at(-1)?.content), /debes consultar: resumen_ventas/)
})

test('si la IA manda argumentos inválidos, herramientas inexistentes o JSON con cercos, se le avisa y sigue', async () => {
  const fenced = call('resumen_ventas', '```json\n{"desde":"2026-11-01","hasta":"2026-11-30"}\n```')
  const { llm, requests } = scriptedLlm([
    reply([call('resumen_ventas', { desde: 'ayer', hasta: 'hoy' }), call('borrar_todo', {}), call('resumen_ventas', '{no json'), fenced]),
    final(accountingOk),
  ])
  const outcome = await runAgent(contable, contable.parseInput(contable.inputExample), ctx, llm)
  assert.equal(outcome.result, 'ok')
  const toolReplies = requests[1].messages.filter((m) => m.role === 'tool').map((m) => String(m.content))
  assert.match(toolReplies[0], /AAAA-MM-DD/)
  assert.match(toolReplies[1], /no existe/)
  assert.match(toolReplies[2], /JSON/)
  assert.match(toolReplies[3], /113\.00/)
})

test('la misma consulta repetida se responde de memoria', async () => {
  const before = calls.length
  const { llm } = scriptedLlm([novemberSales(), novemberSales(), final(accountingOk)])
  const outcome = await runAgent(contable, contable.parseInput(contable.inputExample), ctx, llm)
  assert.equal(outcome.result, 'ok')
  assert.equal(calls.length - before, 1)
})

test('un resultado con formato incorrecto se devuelve para que la IA lo corrija', async () => {
  const { llm, requests } = scriptedLlm([final({ esFactura: 'sí' }), final(goodInvoice)])
  const outcome = await runAgent(facturas, invoiceInput(), ctx, llm)
  assert.equal(outcome.result, 'ok')
  assert.equal(outcome.steps, 2)
  assert.match(String(requests[1].messages.at(-1)?.content), /tiene problemas/)
})

test('si tras dos correcciones sigue sin cuadrar, se entrega marcado para revisión (no se pierde el trabajo)', async () => {
  const rag = findAgent('rag')!
  const bad = { respuesta: 'Cuesta 25 000', fuentes: ['Producto inventado'], sinInformacion: false }
  const { llm } = scriptedLlm([reply([call('buscar_catalogo', { consulta: 'limpieza' })]), final(bad), final(bad), final(bad)])
  const outcome = await runAgent(rag, rag.parseInput(rag.inputExample), ctx, llm)
  assert.equal(outcome.result, 'revisar')
  assert.match(outcome.reviewReason ?? '', /Verificación pendiente: .*Producto inventado/)
  assert.ok(outcome.output)
})

test('si la IA responde solo texto se le pide entregar; en el penúltimo paso se le avisa', async () => {
  const { llm, requests } = scriptedLlm([reply([], 'Listo, ya revisé.'), final(goodInvoice)])
  const outcome = await runAgent(facturas, invoiceInput(), ctx, llm)
  assert.equal(outcome.result, 'ok')
  assert.match(String(requests[1].messages.at(-1)?.content), /entregar_resultado/)

  const slow = scriptedLlm([novemberSales(), final(accountingOk)])
  await runAgent(contable, contable.parseInput(contable.inputExample), ctx, slow.llm, { maxSteps: 2 })
  assert.match(String(slow.requests[1].messages.at(-1)?.content), /Te queda un solo paso/)
})

test('respeta el límite de consultas y el tiempo máximo', async () => {
  const { llm, requests } = scriptedLlm([
    reply([call('resumen_ventas', { desde: '2026-11-01', hasta: '2026-11-30' }), call('resumen_ventas', { desde: '2026-11-01', hasta: '2026-11-15' })]),
    final(accountingOk),
  ])
  await runAgent(contable, contable.parseInput(contable.inputExample), ctx, llm, { maxToolCalls: 1 })
  assert.match(String(requests[1].messages.at(-1)?.content), /límite de 1 consultas/)

  const late = await runAgent(facturas, invoiceInput(), ctx, scriptedLlm([]).llm, { deadlineMs: -1 })
  assert.equal(late.result, 'error')
  assert.match(late.error ?? '', /tiempo máximo/)
})

test('termina en error si se agotan los pasos o falla el proveedor', async () => {
  const loop = scriptedLlm([reply([], 'a'), reply([], 'b')])
  const tooLong = await runAgent(facturas, invoiceInput(), ctx, loop.llm, { maxSteps: 2 })
  assert.equal(tooLong.result, 'error')
  assert.match(tooLong.error ?? '', /2 pasos/)

  const down = scriptedLlm([new LlmError('El proveedor de IA está saturado; intenta en unos minutos', 429)])
  const failed = await runAgent(facturas, invoiceInput(), ctx, down.llm)
  assert.equal(failed.result, 'error')
  assert.match(failed.error ?? '', /saturado/)
})

test('responde todas las llamadas aunque la entrega venga junto a otras herramientas', async () => {
  const { llm, requests } = scriptedLlm([reply([call(FINAL_TOOL, accountingOk), call('resumen_ventas', { desde: '2026-11-01', hasta: '2026-11-30' })])])
  const outcome = await runAgent(contable, contable.parseInput(contable.inputExample), ctx, llm)
  // Las herramientas de datos se ejecutan primero, así la entrega ya tiene los datos.
  assert.equal(outcome.result, 'ok')
  assert.equal(outcome.output?.ingresos, 113)
  assert.equal(requests.length, 1)
})

/* ---------- Cliente HTTP ---------- */

const okResponse = (message: Record<string, unknown>, usage = { prompt_tokens: 3, completion_tokens: 4, prompt_cache_hit_tokens: 2 }) =>
  new Response(JSON.stringify({ choices: [{ message }], usage }), { status: 200 })

test('el cliente usa deepseek-flash sin modo pensamiento y no expone la llave en los errores', async () => {
  const seen: Array<{ url: string; body: Record<string, unknown> }> = []
  const fakeFetch = (async (url: string, init: RequestInit) => {
    seen.push({ url, body: JSON.parse(String(init.body)) })
    return okResponse({ content: null, tool_calls: [call(FINAL_TOOL, {})] })
  }) as unknown as typeof fetch
  const client = createLlmClient({ apiKey: 'sk-secreta', fetch: fakeFetch })
  const response = await client.chat({ messages: [{ role: 'user', content: 'hola' }], tools: [] })
  assert.equal(seen[0].url, 'https://api.deepseek.com/chat/completions')
  assert.equal(seen[0].body.model, 'deepseek-flash')
  assert.deepEqual(seen[0].body.thinking, { type: 'disabled' })
  assert.equal(seen[0].body.temperature, 0.2)
  assert.deepEqual(response.usage, { promptTokens: 3, completionTokens: 4, cacheHitTokens: 2 })

  // Con otro proveedor no se envía el parámetro de DeepSeek.
  const other = createLlmClient({ apiKey: 'k', baseUrl: 'https://otro.ai/v1', model: 'x', fetch: fakeFetch })
  await other.chat({ messages: [], tools: [] })
  assert.equal(seen[1].body.thinking, undefined)

  const denied = createLlmClient({ apiKey: 'sk-secreta', fetch: (async () => new Response('{}', { status: 401 })) as unknown as typeof fetch })
  await assert.rejects(denied.chat({ messages: [], tools: [] }), (error: Error) => {
    assert.ok(error instanceof LlmError)
    assert.doesNotMatch(error.message, /sk-secreta/)
    return true
  })
  assert.throws(() => createLlmClient({ apiKey: '' }), LlmError)
})

test('el cliente reintenta fallas temporales y normaliza argumentos que vienen como objeto', async () => {
  let attempts = 0
  const flaky = (async () => {
    attempts++
    if (attempts < 3) return new Response('{}', { status: 503 })
    return okResponse({ content: null, tool_calls: [{ id: 'x', type: 'function', function: { name: 'f', arguments: { a: 1 } } }], reasoning_content: 'pensé' })
  }) as unknown as typeof fetch
  const client = createLlmClient({ apiKey: 'k', fetch: flaky, retryDelaysMs: [1, 1, 1] })
  const response = await client.chat({ messages: [], tools: [] })
  assert.equal(attempts, 3)
  assert.equal(response.message.tool_calls?.[0].function.arguments, '{"a":1}')
  assert.equal(response.message.reasoning_content, 'pensé')
})

test('en modo pensamiento el razonamiento se reenvía en el siguiente paso (DeepSeek lo exige)', async () => {
  const thinkingLlm = scriptedLlm([
    { ...novemberSales(), message: { ...novemberSales().message, reasoning_content: 'necesito las ventas' } },
    final(accountingOk),
  ])
  await runAgent(contable, contable.parseInput(contable.inputExample), ctx, thinkingLlm.llm)
  const assistant = thinkingLlm.requests[1].messages.find((m) => m.role === 'assistant')
  assert.equal((assistant as { reasoning_content?: string }).reasoning_content, 'necesito las ventas')
})
