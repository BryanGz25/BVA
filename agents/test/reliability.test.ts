import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  FINAL_TOOL, LlmError, OUT_OF_TIME_ERROR, createLlmClient, findAgent, providerErrorDetail, providerHost, retryAfterMs, runAgent, runWahaAutomation,
  WAHA_HOLDING_TEXT, WAHA_TIMEOUT_NOTE, type LlmClient, type WahaAgentAccess, type WahaAutomationOutcome, type WahaAutomationStore,
} from '../src/index.js'
import { call, ctx, final, reply, scriptedLlm } from './fixtures.js'

const PRIVATE = 'DATO-PRIVADO-DEL-CLIENTE'
const request = () => ({ messages: [{ role: 'user' as const, content: `Mi cédula es ${PRIVATE}` }], tools: [] })
const ok = () =>
  new Response(JSON.stringify({ choices: [{ message: { content: null, tool_calls: [call(FINAL_TOOL, {})] } }], usage: {} }), { status: 200 })

/** fetch simulado que contesta en orden y cuenta los intentos y su momento. */
function scriptedFetch(responses: Array<() => Response>) {
  const at: number[] = []
  const fetch = (async () => {
    at.push(Date.now())
    return responses[Math.min(at.length - 1, responses.length - 1)]!()
  }) as unknown as typeof globalThis.fetch
  return { fetch, at }
}

/* ---------- Reintentos ---------- */

test('429 con Retry-After: espera lo que pide el proveedor (con tope) y no las esperas por defecto', async () => {
  const { fetch, at } = scriptedFetch([() => new Response('{}', { status: 429, headers: { 'retry-after': '0.05' } }), ok])
  // Las esperas por defecto serían de 5 s: si se usaran, la prueba tardaría.
  const client = createLlmClient({ apiKey: 'k', fetch, retryDelaysMs: [5_000, 5_000, 5_000] })
  await client.chat(request())
  assert.equal(at.length, 2)
  const waited = at[1]! - at[0]!
  assert.ok(waited >= 40 && waited < 1_000, `esperó ${waited} ms`)

  // Un Retry-After enorme se recorta al tope.
  const capped = scriptedFetch([() => new Response('{}', { status: 429, headers: { 'retry-after': '3600' } }), ok])
  await createLlmClient({ apiKey: 'k', fetch: capped.fetch, maxRetryAfterMs: 30 }).chat(request())
  assert.ok(capped.at[1]! - capped.at[0]! < 1_000)
})

test('Retry-After acepta segundos y fecha HTTP', () => {
  assert.equal(retryAfterMs('2'), 2_000)
  assert.equal(retryAfterMs(new Date(10_000).toUTCString(), 4_000), 6_000)
  assert.equal(retryAfterMs('mañana'), null)
  assert.equal(retryAfterMs(null), null)
})

test('503 persistente: 1 intento + 3 reintentos y el error dice el código', async () => {
  const { fetch, at } = scriptedFetch([() => new Response('{"error":{"message":"overloaded"}}', { status: 503 })])
  const client = createLlmClient({ apiKey: 'k', fetch, retryDelaysMs: [1, 1, 1] })
  await assert.rejects(client.chat(request()), (error: Error) => {
    assert.ok(error instanceof LlmError)
    assert.equal(error.status, 503)
    assert.match(error.message, /falla temporal \(HTTP 503: overloaded\)/)
    return true
  })
  assert.equal(at.length, 4)
})

test('las esperas por defecto son 2 s, 6 s y 15 s con jitter, y no pasan del tiempo que queda', async () => {
  const { fetch, at } = scriptedFetch([() => new Response('{}', { status: 429 })])
  const started = Date.now()
  // Quedan 300 ms: esperar 2 s no cabe, así que se entrega de una vez el motivo real (no «se acabó el tiempo»).
  await assert.rejects(
    createLlmClient({ apiKey: 'k', fetch }).chat({ ...request(), deadline: Date.now() + 300 }),
    /saturado o se agotó la cuota; intenta en unos minutos \(HTTP 429\)/,
  )
  assert.equal(at.length, 1)
  assert.ok(Date.now() - started < 300)
})

test('400 con cuerpo de error: guarda el motivo del proveedor, sin reintentar y sin la petición', async () => {
  // Forma de Gemini: un arreglo con { error: { code, message, status } }.
  const body = JSON.stringify([{ error: { code: 400, message: 'Function call is missing a thought_signature.\nRevise', status: 'INVALID_ARGUMENT' } }])
  const { fetch, at } = scriptedFetch([() => new Response(body, { status: 400 })])
  await assert.rejects(createLlmClient({ apiKey: 'k', fetch }).chat(request()), (error: Error) => {
    assert.equal(error.message, 'El proveedor de IA rechazó la petición (HTTP 400: 400 INVALID_ARGUMENT: Function call is missing a thought_signature. Revise)')
    assert.doesNotMatch(error.message, new RegExp(PRIVATE))
    assert.doesNotMatch(error.message, /revisa el modelo/)
    return true
  })
  assert.equal(at.length, 1)
})

test('401 sin reintentos, 402 sin saldo y 404 de modelo: mensajes distintos y sin la llave', async () => {
  const cases: Array<[number, RegExp]> = [[401, /llave .* no es válida/], [403, /llave/], [402, /no tiene saldo/], [404, /no encontró el modelo/]]
  for (const [status, expected] of cases) {
    const { fetch, at } = scriptedFetch([() => new Response('{"error":{"message":"Incorrect API key sk-secreta12345"}}', { status })])
    await assert.rejects(createLlmClient({ apiKey: 'sk-secreta12345', fetch }).chat(request()), (error: Error) => {
      assert.match(error.message, expected)
      assert.doesNotMatch(error.message, /sk-secreta12345/)
      return true
    })
    assert.equal(at.length, 1, `HTTP ${status} no se reintenta`)
  }
})

test('el detalle del proveedor se limpia: sin saltos, sin llaves y recortado', () => {
  assert.equal(providerErrorDetail('no es json'), null)
  assert.equal(providerErrorDetail('{"error":"cuota diaria agotada"}'), 'cuota diaria agotada')
  assert.match(providerErrorDetail('{"error":{"message":"bad key AIzaSyA1234567890abcdefghijklmn"}}')!, /\[llave\]/)
  assert.ok(providerErrorDetail(JSON.stringify({ error: { message: 'x'.repeat(500) } }))!.length <= 200)
})

/* ---------- Proveedor, modelo y razonamiento ---------- */

test('el cliente informa solo el host del proveedor y el modelo; la ejecución lo guarda', async () => {
  assert.equal(providerHost('https://usuario:clave@api.ejemplo.ai/v1?key=1'), 'api.ejemplo.ai')
  const { fetch } = scriptedFetch([ok])
  const client = createLlmClient({ apiKey: 'k', baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-x', fetch })
  assert.deepEqual(client.info, { provider: 'generativelanguage.googleapis.com', model: 'gemini-x' })

  const facturas = findAgent('facturas')!
  const outcome = await runAgent(facturas, facturas.parseInput(facturas.inputExample), ctx, client)
  assert.deepEqual(outcome.llm, { provider: 'generativelanguage.googleapis.com', model: 'gemini-x' })
  assert.equal((await runAgent(facturas, facturas.parseInput(facturas.inputExample), ctx, scriptedLlm([new LlmError('x')]).llm)).llm, null)
})

test('reasoning_effort solo se envía si se configura (sin cambiar el comportamiento por defecto)', async () => {
  const bodies: Array<Record<string, unknown>> = []
  const fetch = (async (_url: string, init: RequestInit) => {
    bodies.push(JSON.parse(String(init.body)))
    return ok()
  }) as unknown as typeof globalThis.fetch
  await createLlmClient({ apiKey: 'k', fetch }).chat(request())
  await createLlmClient({ apiKey: 'k', baseUrl: 'https://g.test/v1', thinking: 'omit', reasoningEffort: 'low', fetch }).chat(request())
  assert.equal(bodies[0]!.reasoning_effort, undefined)
  assert.equal(bodies[1]!.reasoning_effort, 'low')
})

/* ---------- Correcciones ---------- */

test('un formato inválido gasta los 2 intentos de corrección y termina en error, sin quemar los 8 pasos', async () => {
  const facturas = findAgent('facturas')!
  const { llm, requests } = scriptedLlm([final({ esFactura: 'sí' }), final({ esFactura: 'sí' }), final({ esFactura: 'sí' }), final({ esFactura: 'sí' })])
  const outcome = await runAgent(facturas, facturas.parseInput(facturas.inputExample), ctx, llm)
  assert.equal(outcome.result, 'error')
  assert.equal(outcome.steps, 3)
  assert.equal(requests.length, 3)
  assert.match(outcome.error ?? '', /no cumple el formato tras 2 correcciones/)
})

test('entregar sin la herramienta obligatoria también gasta correcciones', async () => {
  const contable = findAgent('contable')!
  const report = { resumen: 'Bien', ingresos: 0, impuestos: 0, pedidos: 0, alertas: [], recomendaciones: [] }
  const { llm } = scriptedLlm([final(report), final(report), final(report), final(report)])
  const outcome = await runAgent(contable, contable.parseInput(contable.inputExample), ctx, llm)
  assert.equal(outcome.result, 'error')
  assert.equal(outcome.steps, 3)
  assert.match(outcome.error ?? '', /sin consultar resumen_ventas/)
})

test('las correcciones se comparten: una de formato y una de verificación agotan el cupo', async () => {
  const rag = findAgent('rag')!
  const bad = { respuesta: 'Cuesta 25 000', fuentes: ['Producto inventado'], sinInformacion: false }
  const { llm } = scriptedLlm([reply([call('buscar_catalogo', { consulta: 'limpieza' })]), final({ respuesta: 1 }), final(bad), final(bad)])
  const outcome = await runAgent(rag, rag.parseInput(rag.inputExample), ctx, llm)
  assert.equal(outcome.result, 'revisar')
  assert.equal(outcome.steps, 4)
  assert.match(outcome.reviewReason ?? '', /Verificación pendiente/)
})

/* ---------- WhatsApp: tope de 45 s ---------- */

const access: WahaAgentAccess = { context: ctx, role: 'Atención al cliente', allowedTools: ['buscar_catalogo'] }
const wahaMessage = { tenantId: '3', session: 'clinica', messageId: 'm-1', chatId: '50688881234@c.us', text: 'Hola' }

test('WhatsApp: si la IA no termina a tiempo, el cliente recibe el aviso de espera y la bandeja lo explica, sin pausar el bot', async () => {
  const finished: WahaAutomationOutcome[] = []
  let handedOff = 0
  const store: WahaAutomationStore = {
    authorize: async () => access,
    listRules: async () => [],
    claim: async () => true,
    holdingAllowed: async () => true,
    handOff: async () => { handedOff++ },
    finish: async (_m, outcome) => { finished.push(outcome) },
  }
  const sent: string[] = []
  const hanging: LlmClient = { chat: ({ signal }) => new Promise((_, reject) => signal?.addEventListener('abort', () => reject(new LlmError('cortada')))) }
  const started = Date.now()
  const outcome = await runWahaAutomation(wahaMessage, store, { sendText: async (m) => { sent.push(m.text) } }, hanging, { deadlineMs: 60 })
  assert.ok(Date.now() - started < 1_000)
  assert.equal(outcome.status, 'failed')
  assert.equal((outcome as { note?: string }).note, WAHA_TIMEOUT_NOTE(60))
  assert.deepEqual(sent, [WAHA_HOLDING_TEXT])
  assert.equal(handedOff, 0)
  assert.equal(OUT_OF_TIME_ERROR, 'El agente superó el tiempo máximo de ejecución')
})
