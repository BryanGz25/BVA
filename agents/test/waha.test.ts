import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import {
  FINAL_TOOL, LlmError, createWahaClient, receiveWahaWebhook, runWahaAutomation, WAHA_HOLDING_TEXT, WAHA_MEDIA_TEXT,
  type AgentDataPort, type WahaAgentAccess, type WahaAutomationOutcome, type WahaAutomationRule, type WahaAutomationStore, type WahaIncomingMessage, type WahaInbox,
} from '../src/index.js'
import { call, ctx, final, reply, scriptedLlm } from './fixtures.js'

const message: WahaIncomingMessage = { tenantId: '3', session: 'clinica', messageId: 'msg-1', chatId: '50688881234@c.us', text: '¿Cuál es el horario?' }
const access: WahaAgentAccess = { context: ctx, role: 'Atención al cliente', allowedTools: ['buscar_catalogo'] }
const rule: WahaAutomationRule = { id: 'r1', contains: 'horario', reply: 'Atendemos de 8 a 5.' }
const answer = { respuesta: 'Con gusto', intencion: 'consulta', escalar: false, motivoEscalamiento: null, prospectoId: null }
const noLlm = () => scriptedLlm([]).llm

/** Almacén en memoria: reclamo atómico y autorización que puede cambiar entre llamadas. */
function memoryStore(options: { grants?: Array<WahaAgentAccess | null | Error>; rules?: WahaAutomationRule[] } = {}) {
  const claimed = new Set<string>()
  const finished: WahaAutomationOutcome[] = []
  const grants = options.grants ?? [access]
  let authorizations = 0
  const store: WahaAutomationStore = {
    async authorize() {
      // La última respuesta se repite.
      const next = grants[Math.min(authorizations, grants.length - 1)]
      authorizations++
      if (next instanceof Error) throw next
      return next
    },
    async listRules() {
      return options.rules ?? []
    },
    async claim(m) {
      const key = `${m.tenantId}:${m.session}:${m.messageId}`
      if (claimed.has(key)) return false
      claimed.add(key)
      return true
    },
    async finish(_m, outcome) {
      finished.push(outcome)
    },
  }
  return { store, claimed, finished, authorizations: () => authorizations }
}

function memorySender(failure?: Error) {
  const sent: Array<{ session: string; chatId: string; text: string }> = []
  return {
    sent,
    async sendText(m: { session: string; chatId: string; text: string }) {
      sent.push(m)
      if (failure) throw failure
      return {}
    },
  }
}

/* ---------- Reclamo duplicado ---------- */

test('WAHA: un mensaje reclamado dos veces a la vez solo se responde una vez', async () => {
  const { store, finished } = memoryStore({ rules: [rule] })
  const sender = memorySender()
  const results = await Promise.all([runWahaAutomation(message, store, sender, noLlm()), runWahaAutomation(message, store, sender, noLlm())])
  assert.deepEqual(results.map((r) => r.status).sort(), ['already-claimed', 'sent'])
  assert.deepEqual(sender.sent, [{ session: 'clinica', chatId: message.chatId, text: rule.reply }])
  assert.deepEqual(finished, [{ status: 'sent', ruleId: 'r1' }])
})

test('WAHA: un duplicado no gasta IA ni cambia el resultado anterior, con o sin autorización', async () => {
  const { store, finished } = memoryStore()
  const sender = memorySender()
  const llm = scriptedLlm([final(answer)])
  assert.equal((await runWahaAutomation(message, store, sender, llm.llm)).status, 'sent')
  assert.equal((await runWahaAutomation(message, store, sender, llm.llm)).status, 'already-claimed')
  assert.equal(llm.requests.length, 1)
  assert.equal(finished.length, 1)

  const denied = memoryStore({ grants: [null] })
  assert.deepEqual(await runWahaAutomation(message, denied.store, sender, llm.llm), { status: 'disabled' })
  assert.deepEqual(await runWahaAutomation(message, denied.store, sender, llm.llm), { status: 'already-claimed' })
  assert.deepEqual(denied.finished, [{ status: 'disabled' }])
  assert.equal(sender.sent.length, 1)
})

/* ---------- Autorización ---------- */

test('WAHA: sin autorización o con la empresa equivocada no se responde', async () => {
  for (const grant of [null, { ...access, context: { ...ctx, tenantId: '99' } }]) {
    const { store } = memoryStore({ grants: [grant], rules: [rule] })
    const sender = memorySender()
    assert.deepEqual(await runWahaAutomation(message, store, sender, noLlm()), { status: 'disabled' })
    assert.equal(sender.sent.length, 0)
  }
})

test('WAHA: la autorización se vuelve a revisar antes de enviar', async () => {
  const revoked: Array<WahaAgentAccess | null> = [
    null,
    { ...access, role: 'Ventas' },
    { ...access, allowedTools: [] },
    { ...access, context: { ...ctx, tenantId: '99' } },
  ]
  for (const second of revoked) {
    const { store, finished, authorizations } = memoryStore({ grants: [access, second] })
    const sender = memorySender()
    assert.deepEqual(await runWahaAutomation(message, store, sender, scriptedLlm([final(answer)]).llm), { status: 'disabled' })
    assert.equal(authorizations(), 2)
    assert.equal(sender.sent.length, 0)
    assert.deepEqual(finished, [{ status: 'disabled' }])
  }
})

test('WAHA: si la autorización falla antes del reclamo, el reintento procesa el mensaje', async () => {
  const { store, claimed, finished } = memoryStore({ grants: [new Error('base caída'), access], rules: [rule] })
  const sender = memorySender()
  await assert.rejects(runWahaAutomation(message, store, sender, noLlm()), /base caída/)
  assert.equal(claimed.size, 0)
  assert.equal((await runWahaAutomation(message, store, sender, noLlm())).status, 'sent')
  assert.equal(sender.sent.length, 1)
  assert.equal(finished.length, 1)
})

test('WAHA: si falla la segunda autorización no se envía y el reintento tampoco reenvía', async () => {
  const { store, claimed, finished } = memoryStore({ grants: [access, new Error('base caída'), access], rules: [rule] })
  const sender = memorySender()
  await assert.rejects(runWahaAutomation(message, store, sender, noLlm()), /base caída/)
  assert.equal(claimed.size, 1)
  assert.equal(finished.length, 0)
  // El reclamo interrumpido lo revisa una persona.
  assert.equal((await runWahaAutomation(message, store, sender, noLlm())).status, 'already-claimed')
  assert.equal(sender.sent.length, 0)
})

/* ---------- Envío incierto ---------- */

test('WAHA: si el envío falla queda "uncertain" y no se reenvía', async () => {
  const { store, finished } = memoryStore({ rules: [rule] })
  const sender = memorySender(new Error('timeout'))
  assert.deepEqual(await runWahaAutomation(message, store, sender, noLlm()), { status: 'uncertain', ruleId: 'r1' })
  assert.deepEqual(finished, [{ status: 'uncertain', ruleId: 'r1' }])
  assert.equal((await runWahaAutomation(message, store, sender, noLlm())).status, 'already-claimed')
  assert.equal(sender.sent.length, 1)

  const ai = memoryStore()
  const outcome = await runWahaAutomation(message, ai.store, memorySender(new Error('red')), scriptedLlm([final(answer)]).llm)
  assert.deepEqual(outcome, { status: 'uncertain', intent: 'consulta' })
})

/* ---------- Agente en WhatsApp ---------- */

test('WAHA: el agente solo recibe las herramientas habilitadas y las de clientes solo con número verificado', async () => {
  const tools = (r: { tools: Array<{ function: { name: string } }> }) => r.tools.map((t) => t.function.name)
  const all = { ...access, allowedTools: ['buscar_catalogo', 'buscar_clientes', 'citas_de_cliente', 'registrar_prospecto'] }
  const verified = scriptedLlm([final(answer)])
  await runWahaAutomation(message, memoryStore({ grants: [all] }).store, memorySender(), verified.llm)
  assert.deepEqual(tools(verified.requests[0]), ['buscar_clientes', 'citas_de_cliente', 'buscar_catalogo', 'registrar_prospecto', FINAL_TOOL])

  // Un chat @lid no trae número: sin datos de clientes aunque la empresa los tenga habilitados.
  const opaque = scriptedLlm([final(answer)])
  await runWahaAutomation({ ...message, chatId: '123456789012345@lid' }, memoryStore({ grants: [all] }).store, memorySender(), opaque.llm)
  assert.deepEqual(tools(opaque.requests[0]), ['buscar_catalogo', 'registrar_prospecto', FINAL_TOOL])

  const none = scriptedLlm([final(answer)])
  await runWahaAutomation(message, memoryStore({ grants: [{ ...access, allowedTools: [] }] }).store, memorySender(), none.llm)
  assert.deepEqual(tools(none.requests[0]), [FINAL_TOOL])
})

test('WAHA: el prospecto se registra con el número verificado del chat, no con el que escriba la IA', async () => {
  const leads: Array<Parameters<AgentDataPort['createLead']>[0]> = []
  const context = { ...ctx, data: { ...ctx.data, async createLead(lead: Parameters<AgentDataPort['createLead']>[0]) { leads.push(lead); return { id: '9' } } } }
  const { llm } = scriptedLlm([
    reply([call('registrar_prospecto', { nombre: 'Laura', correo: null, telefono: '+50611112222', origen: 'web', nota: 'Quiere precio de limpieza' })]),
    final({ ...answer, intencion: 'compra', prospectoId: '9' }),
  ])
  const { store } = memoryStore({ grants: [{ context, role: 'Atención al cliente', allowedTools: ['registrar_prospecto'] }] })
  const outcome = await runWahaAutomation(message, store, memorySender(), llm)
  assert.equal(outcome.status, 'sent')
  assert.equal(leads.length, 1)
  assert.equal(leads[0].phone, '+50688881234')
  assert.equal(leads[0].source, 'whatsapp')
})

test('WAHA: la IA recibe la conversación anterior como datos', async () => {
  const { llm, requests } = scriptedLlm([final(answer)])
  const history = [{ de: 'cliente' as const, texto: '¿Tienen espacio el viernes?' }, { de: 'empresa' as const, texto: 'Sí, a las 10 y a las 3.' }]
  await runWahaAutomation({ ...message, text: 'A las 3 entonces' }, { ...memoryStore().store, history: async () => history }, memorySender(), llm)
  const sent = JSON.stringify(requests[0].messages)
  assert.match(sent, /<datos>[^]*historial[^]*Tienen espacio el viernes[^]*a las 3[^]*<\/datos>/)
})

test('WAHA: lo escalado queda para una persona con el motivo y la sugerencia, pausa el bot y avisa al cliente', async () => {
  const sender = memorySender()
  let handedOff = 0
  const base = memoryStore()
  const store = { ...base.store, holdingAllowed: async () => true, handOff: async () => { handedOff++ } }
  const escalated = scriptedLlm([final({ ...answer, intencion: 'queja', escalar: true, motivoEscalamiento: 'Cobro doble' })])
  const outcome = await runWahaAutomation(message, store, sender, escalated.llm)
  assert.deepEqual(outcome, { status: 'review', intent: 'queja', note: 'Cobro doble', suggestion: 'Con gusto', holding: true })
  assert.equal(handedOff, 1)
  assert.deepEqual(sender.sent.map((m) => m.text), [WAHA_HOLDING_TEXT])
})

test('WAHA: si la IA falla queda el motivo real y el aviso solo sale cuando se permite', async () => {
  const sender = memorySender()
  const down = scriptedLlm([new LlmError('El proveedor de IA está saturado', 429)])
  const once = { ...memoryStore().store, holdingAllowed: async () => true }
  const outcome = await runWahaAutomation(message, once, sender, down.llm)
  assert.equal(outcome.status, 'failed')
  assert.match(String((outcome as { note?: string }).note), /saturado/)
  assert.deepEqual(sender.sent.map((m) => m.text), [WAHA_HOLDING_TEXT])

  // Ya se avisó hace poco: no se repite.
  const quiet = memorySender()
  const again = { ...memoryStore().store, holdingAllowed: async () => false }
  assert.equal((await runWahaAutomation(message, again, quiet, scriptedLlm([new LlmError('saturado', 429)]).llm)).status, 'failed')
  assert.equal(quiet.sent.length, 0)

  // Sin holdingAllowed (almacén anterior) no se avisa, y sin IA configurada queda en revisión con el motivo.
  const silent = memorySender()
  assert.deepEqual(await runWahaAutomation(message, memoryStore().store, silent, null), { status: 'review', note: 'La IA no está configurada', holding: false })
  assert.equal(silent.sent.length, 0)
})

/* ---------- Webhook y cliente ---------- */

const secret = 'secreto'
const sign = (body: Buffer) => createHmac('sha512', secret).update(body).digest('hex')
const event = { event: 'message', session: 'clinica', payload: { id: 'msg-1', from: '50688881234@c.us', fromMe: false, body: 'Hola' } }

test('WAHA: el webhook exige firma válida y guarda cada mensaje una sola vez', async () => {
  const stored = new Set<string>()
  const inbox: WahaInbox = {
    tenantForSession: async (session) => (session === 'clinica' ? '3' : null),
    insertOnce: async (m) => {
      if (stored.has(m.messageId)) return 'duplicate'
      stored.add(m.messageId)
      return 'stored'
    },
  }
  const receive = (value: unknown) => {
    const body = Buffer.from(typeof value === 'string' ? value : JSON.stringify(value))
    return receiveWahaWebhook(body, sign(body), secret, inbox)
  }
  const body = Buffer.from(JSON.stringify(event))
  assert.equal(await receiveWahaWebhook(body, null, secret, inbox), 'unauthorized')
  assert.equal(await receiveWahaWebhook(body, sign(Buffer.from('otro')), secret, inbox), 'unauthorized')
  assert.equal(stored.size, 0)
  assert.equal(await receive(event), 'stored')
  assert.equal(await receive(event), 'duplicate')
  assert.equal(await receive({ ...event, payload: { ...event.payload, fromMe: true } }), 'ignored')
  assert.equal(await receive({ ...event, session: 'otra' }), 'ignored')
  assert.equal(await receive('{no json'), 'invalid')
})

test('WAHA: con includeOwn guarda la conversación completa: propios, adjuntos y nombre', async () => {
  const seen: WahaIncomingMessage[] = []
  const inbox: WahaInbox = { tenantForSession: async () => '3', insertOnce: async (m) => { seen.push(m); return 'stored' } }
  const receive = (value: unknown) => {
    const body = Buffer.from(JSON.stringify(value))
    return receiveWahaWebhook(body, sign(body), secret, inbox, { includeOwn: true })
  }
  const any = (payload: Record<string, unknown>) => ({ event: 'message.any', session: 'clinica', payload })
  assert.equal(await receive(any({ id: 'a', from: '50688881234@c.us', fromMe: false, body: 'Hola', _data: { Info: { PushName: 'Ana' } } })), 'stored')
  assert.equal(await receive(any({ id: 'b', from: '50600000000@c.us', to: '50688881234@c.us', fromMe: true, body: 'Con gusto' })), 'stored')
  assert.equal(await receive(any({ id: 'c', from: '50688881234@c.us', fromMe: false, body: '', hasMedia: true })), 'stored')
  assert.equal(await receive(any({ id: 'd', from: '1203@g.us', fromMe: false, body: 'grupo' })), 'ignored')
  assert.deepEqual(seen.map((m) => [m.chatId, m.fromMe, m.media, m.contactName]), [
    ['50688881234@c.us', false, false, 'Ana'],
    ['50688881234@c.us', true, false, null],
    ['50688881234@c.us', false, true, null],
  ])
  assert.equal(seen[2]!.text, WAHA_MEDIA_TEXT)
  // Sin la opción, message.any y los propios se ignoran como antes.
  const body = Buffer.from(JSON.stringify(any({ id: 'e', from: '50688881234@c.us', fromMe: false, body: 'Hola' })))
  assert.equal(await receiveWahaWebhook(body, sign(body), secret, inbox), 'ignored')
})

test('WAHA: el cliente envía con la clave y lanza si el servidor responde error', async () => {
  const seen: RequestInit[] = []
  const ok = (async (_url: URL, init: RequestInit) => {
    seen.push(init)
    return new Response('{"id":"1"}')
  }) as unknown as typeof fetch
  const target = { session: 'clinica', chatId: message.chatId, text: 'Hola' }
  await createWahaClient({ baseUrl: 'https://waha.local', apiKey: 'k' }, ok).sendText(target)
  assert.equal((seen[0].headers as Record<string, string>)['X-Api-Key'], 'k')
  const down = (async () => new Response('', { status: 500 })) as unknown as typeof fetch
  await assert.rejects(createWahaClient({ baseUrl: 'https://waha.local', apiKey: 'k' }, down).sendText(target), /HTTP 500/)
})

test('WAHA: el número de un chat @c.us llega como contacto verificado; un @lid no', async () => {
  const phone = scriptedLlm([final(answer)])
  await runWahaAutomation(message, memoryStore().store, memorySender(), phone.llm)
  assert.match(JSON.stringify(phone.requests[0].messages), /contactoVerificado[^}]*\+50688881234/)
  const hidden = scriptedLlm([final(answer)])
  await runWahaAutomation({ ...message, chatId: '123456789012345@lid' }, memoryStore().store, memorySender(), hidden.llm)
  assert.doesNotMatch(JSON.stringify(hidden.requests[0].messages), /123456789012345/)
})
