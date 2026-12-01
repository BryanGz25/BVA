import { test } from 'node:test'
import assert from 'node:assert/strict'
import { setTimeout as sleep } from 'node:timers/promises'
import {
  DEFAULT_DEADLINE_MS, DEFAULT_MAX_TOTAL_TOKENS, LlmError, createLlmClient, findAgent, runAgent,
  type AgentContext, type LlmClient,
} from '../src/index.js'
import { call, ctx, data, final, reply, scriptedLlm } from './fixtures.js'

const contable = findAgent('contable')!
const input = () => contable.parseInput(contable.inputExample)
const sales = () => reply([call('resumen_ventas', { desde: '2026-11-01', hasta: '2026-11-30' })])
const report = { resumen: 'Bien', ingresos: 0, impuestos: 0, pedidos: 0, alertas: [], recomendaciones: [] }

/* ---------- Tiempo máximo ---------- */

test('los topes por defecto son 150 s y 300 000 tokens', () => {
  assert.equal(DEFAULT_DEADLINE_MS, 150_000)
  assert.equal(DEFAULT_MAX_TOTAL_TOKENS, 300_000)
})

test('una IA colgada que respeta la señal se corta al cumplirse el tiempo', async () => {
  let aborted = false
  const llm: LlmClient = {
    chat: ({ signal }) =>
      new Promise((_, reject) => {
        assert.ok(signal)
        signal.addEventListener('abort', () => {
          aborted = true
          reject(new LlmError('cortada'))
        })
      }),
  }
  const started = Date.now()
  const outcome = await runAgent(contable, input(), ctx, llm, { deadlineMs: 60 })
  assert.equal(outcome.result, 'error')
  assert.match(outcome.error ?? '', /tiempo máximo/)
  assert.ok(aborted)
  assert.ok(Date.now() - started < 1_000)
})

test('aunque la IA ignore la señal, la ejecución no pasa del límite', async () => {
  const llm: LlmClient = { chat: () => new Promise(() => undefined) }
  const started = Date.now()
  const outcome = await runAgent(contable, input(), ctx, llm, { deadlineMs: 60 })
  assert.equal(outcome.result, 'error')
  assert.match(outcome.error ?? '', /tiempo máximo/)
  assert.equal(outcome.steps, 1)
  assert.ok(Date.now() - started < 1_000)
})

test('una herramienta colgada recibe la señal y no alarga la ejecución', async () => {
  let toolSignal: AbortSignal | undefined
  const hanging = {
    ...contable,
    tools: contable.tools.map((tool) => ({
      ...tool,
      execute: (_args: Record<string, unknown>, _ctx: AgentContext, signal?: AbortSignal) => {
        toolSignal = signal
        return new Promise<never>(() => undefined)
      },
    })),
  }
  const { llm, requests } = scriptedLlm([sales(), final(report)])
  const started = Date.now()
  const outcome = await runAgent(hanging, input(), ctx, llm, { deadlineMs: 60 })
  assert.equal(outcome.result, 'error')
  assert.match(outcome.error ?? '', /tiempo máximo/)
  assert.equal(toolSignal?.aborted, true)
  assert.equal(requests.length, 1)
  assert.ok(Date.now() - started < 1_000)
})

test('el tiempo es acumulado: varios pasos lentos no suman más que el límite', async () => {
  const slowCtx: AgentContext = {
    ...ctx,
    data: {
      ...data,
      salesSummary: async (from, to) => {
        await sleep(40)
        return data.salesSummary(from, to)
      },
    },
  }
  const { llm } = scriptedLlm([sales(), reply([], 'pienso'), reply([], 'sigo')])
  const slowLlm: LlmClient = {
    chat: async (request) => {
      await sleep(40)
      return llm.chat(request)
    },
  }
  const started = Date.now()
  const outcome = await runAgent(contable, input(), slowCtx, slowLlm, { deadlineMs: 100 })
  assert.equal(outcome.result, 'error')
  assert.match(outcome.error ?? '', /tiempo máximo/)
  assert.ok(Date.now() - started < 1_000)
})

test('el cliente HTTP corta la petición y los reintentos al abortarse la ejecución', async () => {
  // AbortSignal.timeout no mantiene vivo el proceso: este temporizador sí.
  const keepAlive = setTimeout(() => undefined, 3_000)
  let attempts = 0
  const hanging = ((_url: string, init: RequestInit) => {
    attempts++
    return new Promise((_, reject) => init.signal!.addEventListener('abort', () => reject(init.signal!.reason)))
  }) as unknown as typeof fetch
  const hung = createLlmClient({ apiKey: 'k', fetch: hanging }).chat({ messages: [], tools: [], signal: AbortSignal.timeout(50) })
  await assert.rejects(hung, /Se acabó el tiempo/)
  assert.equal(attempts, 1)

  // Durante la espera entre reintentos (1 s) también se corta.
  let busyAttempts = 0
  const busy = (async () => {
    busyAttempts++
    return new Response('{}', { status: 503 })
  }) as unknown as typeof fetch
  const started = Date.now()
  const retried = createLlmClient({ apiKey: 'k', fetch: busy }).chat({ messages: [], tools: [], signal: AbortSignal.timeout(50) })
  await assert.rejects(retried, /Se acabó el tiempo/)
  clearTimeout(keepAlive)
  assert.equal(busyAttempts, 1)
  assert.ok(Date.now() - started < 900)
})

/* ---------- Tope de tokens ---------- */

test('al superar maxTotalTokens termina en error y conserva el consumo', async () => {
  // La IA simulada gasta 15 tokens por paso.
  const { llm, requests } = scriptedLlm([sales(), final(report)])
  const outcome = await runAgent(contable, input(), ctx, llm, { maxTotalTokens: 20 })
  assert.equal(outcome.result, 'error')
  assert.equal(outcome.output, null)
  assert.match(outcome.error ?? '', /límite de 20 tokens/)
  assert.equal(outcome.usage.promptTokens + outcome.usage.completionTokens, 30)
  assert.equal(requests.length, 2)

  const early = scriptedLlm([sales(), final(report)])
  const first = await runAgent(contable, input(), ctx, early.llm, { maxTotalTokens: 10 })
  assert.equal(first.result, 'error')
  assert.equal(early.requests.length, 1)
  assert.deepEqual(first.tools, [])

  const enough = await runAgent(contable, input(), ctx, scriptedLlm([sales(), final(report)]).llm, { maxTotalTokens: 30 })
  assert.equal(enough.result, 'ok')
})

/* ---------- Respuesta truncada ---------- */

test('finish_reason "length" es una respuesta truncada, no un JSON inválido', async () => {
  const cut = { id: 'x', type: 'function', function: { name: 'entregar_resultado', arguments: '{"resumen":"Bi' } }
  const body = JSON.stringify({
    choices: [{ finish_reason: 'length', message: { content: null, tool_calls: [cut] } }],
    usage: { prompt_tokens: 3, completion_tokens: 4096 },
  })
  const truncated = (async () => new Response(body, { status: 200 })) as unknown as typeof fetch
  const client = createLlmClient({ apiKey: 'k', fetch: truncated })
  await assert.rejects(client.chat({ messages: [], tools: [] }), (error: Error) => {
    assert.ok(error instanceof LlmError)
    assert.match(error.message, /truncada.*4096 tokens/)
    return true
  })
  const outcome = await runAgent(contable, input(), ctx, client)
  assert.equal(outcome.result, 'error')
  assert.match(outcome.error ?? '', /truncada/)
})
