import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createLlmClient, findAgent, runAgent } from '../src/index.js'
import { clock, ctx } from './fixtures.js'

/** Respuesta con la forma del modo compatible de Gemini: cada llamada trae su firma de razonamiento. */
const geminiReply = (calls: Array<{ name: string; args: object }>, n: number) => ({
  choices: [{
    finish_reason: 'tool_calls',
    message: {
      content: null,
      tool_calls: calls.map((c, i) => ({
        id: `call_${n}_${i}`,
        type: 'function',
        function: { name: c.name, arguments: JSON.stringify(c.args) },
        extra_content: { google: { thought_signature: `firma-${n}-${i}` } },
      })),
    },
  }],
  usage: { prompt_tokens: 10, completion_tokens: 5 },
})

test('Gemini: la firma de razonamiento de cada llamada vuelve tal cual en el paso siguiente', async () => {
  const agent = findAgent('redes')!
  const dataTool = agent.tools.find((t) => t.name !== 'entregar_resultado')!.name
  const bodies: any[] = []
  let step = 0
  const fakeFetch = (async (_url: string, init: RequestInit) => {
    bodies.push(JSON.parse(String(init.body)))
    step++
    const reply = step === 1
      ? geminiReply([{ name: dataTool, args: {} }], step)
      : geminiReply([{ name: 'entregar_resultado', args: {} }], step)
    return new Response(JSON.stringify(reply), { status: 200, headers: { 'content-type': 'application/json' } })
  }) as typeof fetch

  const llm = createLlmClient({ apiKey: 'k', baseUrl: 'https://gemini.test/v1beta/openai', model: 'gemini-x', thinking: 'omit', fetch: fakeFetch })
  await runAgent(agent, agent.parseInput(agent.inputExample, clock), ctx, llm)

  assert.ok(bodies.length >= 2, 'hubo un segundo paso')
  const assistant = bodies[1].messages.find((m: any) => m.role === 'assistant' && m.tool_calls)
  assert.deepEqual(assistant.tool_calls[0].extra_content, { google: { thought_signature: 'firma-1-0' } })
  assert.equal(bodies[0].thinking, undefined, 'con omit no se manda el parámetro de DeepSeek')
})
