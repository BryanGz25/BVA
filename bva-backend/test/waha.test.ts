import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { Sequelize } from 'sequelize'
import type { LlmClient, LlmResponse } from 'bva-agents'

process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS ??= '4'
process.env.CORS_ORIGIN = 'http://localhost:5173'
process.env.AGENTS_LLM_API_KEY = ''
process.env.WAHA_WEBHOOK_SECRET = ''

const { initModels } = await import('../src/models/index.js')
const { createApp } = await import('../src/app.js')
const { parseWaha } = await import('../src/config/waha.js')
const { setLlmClientForTests, syncAgentCatalog } = await import('../src/services/agentService.js')
const { recoverWahaMessages, processWahaMessage, pruneWahaMessages, takeTenantSlot, WAHA_CHAT_LIMITS, WAHA_MAX_AGE_MS, WAHA_MESSAGE_DAYS, WAHA_RUNS_PER_MINUTE } = await import('../src/services/wahaService.js')

const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(sequelize)

const SECRET = 'clave-hmac-de-waha-para-las-pruebas'
const waha = parseWaha({ secret: SECRET, sessions: 'clinica:clinica-waha,hotel:hotel-waha', baseUrl: 'http://waha:3000', apiKey: 'k' }, false)!
const sent: Array<{ session: string; chatId: string; text: string }> = []
const requests: string[] = []
const llm: LlmClient = {
  async chat(request): Promise<LlmResponse> {
    requests.push(JSON.stringify(request.messages))
    const output = { respuesta: 'Con gusto', intencion: 'consulta', escalar: false, motivoEscalamiento: null, prospectoId: null }
    return {
      message: { content: null, tool_calls: [{ id: 'x', type: 'function', function: { name: 'entregar_resultado', arguments: JSON.stringify(output) } }] },
      usage: { promptTokens: 1, completionTokens: 1, cacheHitTokens: 0 },
    }
  },
}

let server: Server
let baseUrl = ''
const listen = async (app: ReturnType<typeof createApp>) => {
  const s = app.listen(0)
  await new Promise((resolve) => s.once('listening', resolve))
  return { s, url: `http://127.0.0.1:${(s.address() as AddressInfo).port}/api` }
}

const event = (id: string, session = 'clinica', body = '¿Cuál es el horario?', from = '50688881234@c.us') =>
  JSON.stringify({ event: 'message', session, payload: { id, from, fromMe: false, body } })
const sign = (body: string) => createHmac('sha512', SECRET).update(body).digest('hex')

/** Como llega de WAHA: sin Origin ni cookie, con la firma del cuerpo. */
async function hook(body: string, signature: string | null = sign(body), path = '/webhooks/waha', url = baseUrl) {
  const response = await fetch(`${url}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(signature ? { 'x-webhook-hmac': signature } : {}) },
    body,
  })
  return response.status
}

async function statusOf(messageId: string): Promise<string | undefined> {
  for (let i = 0; i < 100; i++) {
    const row = await m.WahaMessage.findOne({ where: { messageId } })
    if (row && row.status !== 'pending' && row.status !== 'processing') return row.status
    await new Promise((resolve) => setTimeout(resolve, 20))
  }
  return (await m.WahaMessage.findOne({ where: { messageId } }))?.status
}

before(async () => {
  await sequelize.sync({ force: true })
  await syncAgentCatalog()
  setLlmClientForTests(llm)
  const clinic = await m.Tenant.create({ slug: 'clinica-waha', name: 'Clínica', status: 'active' })
  await m.Tenant.create({ slug: 'hotel-waha', name: 'Hotel', status: 'active' })
  await m.TenantModule.create({ tenantId: clinic.id, moduleKey: 'ai_agents', enabled: true })
  const agent = await m.Agent.findOne({ where: { code: 'atencion' } })
  await m.AgentLicense.create({ tenantId: clinic.id, agentId: agent!.id, activeFrom: new Date(Date.now() - 1000) })
  const app = createApp({ waha, wahaSender: { sendText: async (message) => void sent.push(message) }, rateLimits: { waha: 1000, global: 10_000 } })
  ;({ s: server, url: baseUrl } = await listen(app))
})

after(async () => {
  setLlmClientForTests(null)
  server.close()
  await sequelize.close()
})

test('WAHA: la configuración se apaga sin secreto y no admite valores a medias', () => {
  assert.equal(parseWaha({}, false), null)
  assert.equal(parseWaha({ sessions: 'a:b' }, false), null)
  assert.throws(() => parseWaha({ secret: 'corto', sessions: 'a:b' }, false), /24/)
  // Sin WAHA_SESSIONS también arranca: cada empresa conecta su número desde el panel.
  assert.equal(parseWaha({ secret: SECRET }, false)?.sessions.size, 0)
  assert.throws(() => parseWaha({ secret: SECRET, sessions: 'a:Mala Empresa' }, false), /formato/)
  assert.throws(() => parseWaha({ secret: SECRET, sessions: 'a:b,a:c' }, false), /repetida/)
  assert.throws(() => parseWaha({ secret: SECRET, sessions: 'a:b', apiKey: 'k' }, false), /juntas/)
  assert.throws(() => parseWaha({ secret: SECRET, sessions: 'a:b', baseUrl: 'http://waha.example.com', apiKey: 'k' }, true), /https/)
  assert.equal(parseWaha({ secret: SECRET, sessions: 'a:b' }, true)!.api, null)
})

test('WAHA: firma ausente o falsa responde 401 y un evento firmado inválido 400', async () => {
  assert.equal(await hook(event('f1'), null), 401)
  assert.equal(await hook(event('f1'), 'a'.repeat(128)), 401)
  assert.equal(await hook(event('f1'), sign(event('otro'))), 401)
  assert.equal(await hook('{no es json', sign('{no es json')), 400)
  assert.equal(await m.WahaMessage.count(), 0)
})

test('WAHA: guarda una sola vez, responde por la empresa de la sesión y usa el número verificado', async () => {
  const body = event('m1')
  assert.deepEqual(await Promise.all([hook(body), hook(body)]), [204, 204])
  assert.equal(await statusOf('m1'), 'sent')
  assert.equal(await hook(body), 204)
  assert.equal(await m.WahaMessage.count({ where: { messageId: 'm1' } }), 1)
  assert.equal(sent.length, 1)
  assert.deepEqual(sent[0], { session: 'clinica', chatId: '50688881234@c.us', text: 'Con gusto' })
  assert.match(requests.at(-1)!, /\+50688881234/)
  // El mismo id con otras mayúsculas es otro mensaje.
  assert.equal(await hook(event('M1')), 204)
  assert.equal(await m.WahaMessage.count({ where: { direction: 'in' } }), 2, 'las respuestas del bot se guardan aparte (salientes)')
  assert.equal(await statusOf('M1'), 'sent')
})

test('WAHA: sin licencia no responde y una sesión desconocida no guarda nada', async () => {
  const before = sent.length
  assert.equal(await hook(event('h1', 'hotel')), 204)
  assert.equal(await statusOf('h1'), 'disabled')
  assert.equal(await hook(event('x1', 'desconocida')), 204)
  assert.equal(await m.WahaMessage.count({ where: { messageId: 'x1' } }), 0)
  assert.equal(sent.length, before)
})

test('WAHA: el cuerpo tiene tope y solo esa ruta queda fuera de la defensa CSRF', async () => {
  const big = event('big', 'clinica', 'a'.repeat(70_000))
  assert.equal(await hook(big), 413)
  assert.equal(await hook(event('c1'), sign(event('c1')), '/webhooks/waha-otro'), 403)
  assert.equal(await hook(event('c1'), sign(event('c1')), '/webhooks/n8n'), 403)
  assert.equal(await hook(event('c1'), sign(event('c1')), '/requests'), 403)
})

test('WAHA: apagado no existe la ruta y encendido tiene límite de peticiones', async () => {
  const off = await listen(createApp({ waha: null }))
  assert.equal(await hook(event('o1'), sign(event('o1')), '/webhooks/waha', off.url), 403)
  off.s.close()
  const limited = await listen(createApp({ waha, rateLimits: { waha: 1 } }))
  assert.equal(await hook(event('l1'), null, '/webhooks/waha', limited.url), 401)
  assert.equal(await hook(event('l1'), null, '/webhooks/waha', limited.url), 429)
  limited.s.close()
})

test('WAHA: los mensajes viejos se borran', async () => {
  const old = new Date(Date.now() - (WAHA_MESSAGE_DAYS + 1) * 86_400_000)
  const total = await m.WahaMessage.count()
  const row = await m.WahaMessage.findOne({ where: { messageId: 'h1' } })
  row!.set('createdAt', old, { raw: true })
  row!.changed('createdAt', true)
  await row!.save({ silent: true })
  assert.equal(await pruneWahaMessages(), 1)
  assert.equal(await m.WahaMessage.count(), total - 1)
})

let chatSeq = 0
const incoming = (tenantId: string, messageId: string, chatId = `5068800${String(++chatSeq).padStart(4, '0')}@c.us`) => ({ tenantId, messageId, session: 'clinica', chatId, text: 'Consulta privada del cliente' })

test('C8: al arrancar retoma los pendientes una vez; los que quedaron procesando no se reenvían', async () => {
  const tenant = await m.Tenant.findOne({ where: { slug: 'clinica-waha' } })
  const pending = incoming(String(tenant!.id), 'recover-pending')
  await m.WahaMessage.create(pending)
  await m.WahaMessage.create({ ...incoming(pending.tenantId, 'recover-recent'), status: 'processing' })
  const old = await m.WahaMessage.create({ ...incoming(pending.tenantId, 'recover-old'), status: 'processing' })
  await sequelize.getQueryInterface().bulkUpdate('waha_messages', { updated_at: new Date(Date.now() - 660_000) }, { id: old.id })
  const before = sent.length
  const sender = { sendText: async (message: typeof sent[number]) => void sent.push(message) }
  await recoverWahaMessages(waha, sender)
  await recoverWahaMessages(waha, sender)
  // Solo el pendiente se responde, y una sola vez aunque se recupere dos veces.
  assert.equal(sent.length, before + 1)
  assert.equal(await statusOf('recover-old'), 'uncertain')
  assert.equal(await statusOf('recover-recent'), 'uncertain')
  const run = await m.AgentRun.findOne({ where: { tenantId: tenant!.id }, order: [['id', 'DESC']] })
  assert.equal(run!.trigger, 'whatsapp')
  assert.equal(run!.promptTokens, 1)
  assert.equal(run!.inputSummary, 'Consulta recibida por WhatsApp')
  assert.equal(run!.output, null)
})

test('C8: cupo agotado pasa a review; regla fija funciona sin IA ni cupo; fallo devuelve cupo', async () => {
  const tenant = await m.Tenant.findOne({ where: { slug: 'clinica-waha' } })
  const tenantId = String(tenant!.id)
  const quota = await m.AgentQuota.findOne({ where: { tenantId, agentCode: 'atencion' } })
  await quota!.update({ usedRuns: quota!.includedRuns, extraRuns: 0 })
  const message = incoming(tenantId, 'no-quota')
  await m.WahaMessage.create(message)
  const sender = { sendText: async (msg: typeof sent[number]) => void sent.push(msg) }
  const before = requests.length
  await processWahaMessage(waha, message, sender)
  assert.equal(await statusOf(message.messageId), 'review')
  assert.equal(requests.length, before)
  const rule = await m.WahaRule.create({ tenantId, contains: 'consulta', reply: 'Respuesta fija' })
  setLlmClientForTests(null)
  const fixed = { ...message, messageId: 'fixed' }
  await m.WahaMessage.create(fixed)
  await processWahaMessage(waha, fixed, sender)
  assert.equal(await statusOf(fixed.messageId), 'sent')
  assert.equal(sent.at(-1)!.text, 'Respuesta fija')
  assert.equal(requests.length, before)
  await quota!.reload()
  assert.equal(quota!.usedRuns, quota!.includedRuns)
  await rule.destroy()
  setLlmClientForTests({ chat: async () => { throw new Error('Fallo simulado') } })
  await quota!.update({ usedRuns: 0 })
  const failed = { ...message, messageId: 'failed-ai' }
  await m.WahaMessage.create(failed)
  await processWahaMessage(waha, failed, sender)
  assert.equal(await statusOf(failed.messageId), 'failed')
  await quota!.reload()
  assert.equal(quota!.usedRuns, 0)
  setLlmClientForTests(llm)
})

test('WhatsApp: un chat que pasa su tope no gasta cupo; lo siguiente lo atiende una persona', async () => {
  const tenant = await m.Tenant.findOne({ where: { slug: 'clinica-waha' } })
  const tenantId = String(tenant!.id)
  const quota = await m.AgentQuota.findOne({ where: { tenantId, agentCode: 'atencion' } })
  await quota!.update({ usedRuns: 0, includedRuns: 1000 })
  const chatId = '50677776666@c.us'
  const sender = { sendText: async (msg: typeof sent[number]) => void sent.push(msg) }
  const messages = Array.from({ length: WAHA_CHAT_LIMITS.perTenMinutes + 2 }, (_, i) => incoming(tenantId, `spam-${i}`, chatId))
  for (const message of messages) await m.WahaMessage.create(message)
  // Todos llegan seguidos, como en una ráfaga (el tope por empresa se prueba aparte, en memoria).
  for (const message of messages) await processWahaMessage(waha, message, sender)
  const statuses = await Promise.all(messages.map((message) => statusOf(message.messageId)))
  assert.deepEqual(statuses, [...Array(WAHA_CHAT_LIMITS.perTenMinutes).fill('sent'), 'review', 'review'])
  await quota!.reload()
  assert.equal(quota!.usedRuns, WAHA_CHAT_LIMITS.perTenMinutes)
  const run = await m.AgentRun.findOne({ where: { tenantId }, order: [['id', 'DESC']] })
  assert.equal(run!.trigger, 'whatsapp')
})

test('WhatsApp: el cupo por minuto de la empresa no se pasa aunque lleguen muchos a la vez', () => {
  const now = Date.now()
  const results = Array.from({ length: WAHA_RUNS_PER_MINUTE + 5 }, () => takeTenantSlot('empresa-rafaga', now))
  assert.equal(results.filter(Boolean).length, WAHA_RUNS_PER_MINUTE)
  // Al minuto siguiente vuelve a haber cupo.
  assert.equal(takeTenantSlot('empresa-rafaga', now + 61_000), true)
})

test('WhatsApp: un mensaje viejo (reconexión o reinicio) no se responde solo', async () => {
  const tenant = await m.Tenant.findOne({ where: { slug: 'clinica-waha' } })
  const before = sent.length
  const sender = { sendText: async (msg: typeof sent[number]) => void sent.push(msg) }
  const stale = { ...incoming(String(tenant!.id), 'stale-1'), receivedAt: new Date(Date.now() - WAHA_MAX_AGE_MS - 60_000) }
  await m.WahaMessage.create(stale)
  await processWahaMessage(waha, stale, sender)
  assert.equal(await statusOf('stale-1'), 'review')

  // Al arrancar: un pendiente que llegó antes de la caída tampoco se responde.
  const old = await m.WahaMessage.create(incoming(String(tenant!.id), 'stale-2'))
  await m.WahaMessage.update({ createdAt: new Date(Date.now() - 3_600_000) }, { where: { id: old.id }, silent: true })
  await recoverWahaMessages(waha, sender)
  assert.equal(await statusOf('stale-2'), 'review')
  assert.equal(sent.length, before)
})

test('WhatsApp: sin API de envío el mensaje queda para una persona, no pendiente', async () => {
  const tenant = await m.Tenant.findOne({ where: { slug: 'clinica-waha' } })
  const noApi = parseWaha({ secret: SECRET, sessions: 'clinica:clinica-waha' }, false)!
  const message = incoming(String(tenant!.id), 'no-api')
  await m.WahaMessage.create(message)
  await processWahaMessage(noApi, message)
  assert.equal(await statusOf('no-api'), 'review')
})

/* ---------- Entrega A del agente de atención ---------- */

const { chatMessages, listChats } = await import('../src/services/wahaChats.js')
const { wahaTools } = await import('../src/services/wahaService.js')
const { createAgentDataPort } = await import('../src/services/agentDataPort.js')
const { LlmError, WAHA_HOLDING_TEXT } = await import('bva-agents')

/** IA de prueba que entrega siempre la misma salida (o falla). */
const answering = (output: Record<string, unknown>): LlmClient => ({
  async chat(request): Promise<LlmResponse> {
    requests.push(JSON.stringify(request.messages))
    return {
      message: { content: null, tool_calls: [{ id: 'x', type: 'function', function: { name: 'entregar_resultado', arguments: JSON.stringify(output) } }] },
      usage: { promptTokens: 1, completionTokens: 1, cacheHitTokens: 0 },
    }
  },
})

async function clinicWithQuota(): Promise<string> {
  const tenant = await m.Tenant.findOne({ where: { slug: 'clinica-waha' } })
  const quota = await m.AgentQuota.findOne({ where: { tenantId: tenant!.id, agentCode: 'atencion' } })
  await quota?.update({ usedRuns: 0, includedRuns: 1000 })
  return String(tenant!.id)
}

test('Atención: si la IA escala, avisa al cliente una vez, pausa el bot y el panel ve el motivo y el borrador', async () => {
  const tenantId = await clinicWithQuota()
  const chatId = '50660001111@c.us'
  const sender = { sendText: async (msg: typeof sent[number]) => void sent.push(msg) }
  setLlmClientForTests(answering({ respuesta: 'Lamentamos lo del cobro, lo revisamos hoy.', intencion: 'queja', escalar: true, motivoEscalamiento: 'Reclamo por cobro doble', prospectoId: null }))
  const first = incoming(tenantId, 'escala-1', chatId)
  await m.WahaMessage.create(first)
  const before = sent.length
  await processWahaMessage(waha, first, sender)
  assert.equal(await statusOf('escala-1'), 'review')
  assert.deepEqual(sent.slice(before).map((s) => s.text), [WAHA_HOLDING_TEXT])
  assert.equal(await m.WahaChat.count({ where: { tenantId, chatId, botPaused: true } }), 1)

  // El aviso quedó en la conversación como mensaje del bot; el panel ve qué entendió la IA.
  const page = await chatMessages(tenantId, chatId)
  const customer = page.messages.find((msg) => msg.direction === 'in')!
  assert.equal(customer.intent, 'queja')
  assert.equal(customer.note, 'Reclamo por cobro doble')
  assert.equal(customer.suggestion, 'Lamentamos lo del cobro, lo revisamos hoy.')
  assert.ok(page.messages.some((msg) => msg.sender === 'bot' && msg.text === WAHA_HOLDING_TEXT))
  assert.equal((await listChats(tenantId)).find((c) => c.chatId === chatId)!.intent, 'queja')

  // Con el bot en pausa, lo siguiente espera a una persona sin otro aviso.
  const second = incoming(tenantId, 'escala-2', chatId)
  await m.WahaMessage.create(second)
  await processWahaMessage(waha, second, sender)
  assert.equal(await statusOf('escala-2'), 'disabled')
  assert.equal(sent.length, before + 1)
  setLlmClientForTests(llm)
})

test('Atención: la IA ve la conversación anterior y una falla guarda el motivo real', async () => {
  const tenantId = await clinicWithQuota()
  const chatId = '50660002222@c.us'
  await m.WahaMessage.create({ ...incoming(tenantId, 'hist-1', chatId), text: '¿Tienen espacio el viernes para limpieza?' })
  await m.WahaMessage.create({ ...incoming(tenantId, 'hist-2', chatId), text: 'Sí, a las 10:00 y a las 15:00.', direction: 'out', sender: 'bot', status: 'sent' })
  const now = { ...incoming(tenantId, 'hist-3', chatId), text: 'A las 3 entonces' }
  await m.WahaMessage.create(now)
  const before = requests.length
  await processWahaMessage(waha, now, { sendText: async (msg) => void sent.push(msg) })
  assert.equal(await statusOf('hist-3'), 'sent')
  const seen = requests.slice(before).join('\n')
  assert.match(seen, /Tienen espacio el viernes/)
  assert.match(seen, /a las 15:00/)

  setLlmClientForTests({ chat: async () => { throw new LlmError('El proveedor de IA está saturado; intenta en unos minutos', 429) } })
  const failing = incoming(tenantId, 'cuota-agotada', '50660003333@c.us')
  await m.WahaMessage.create(failing)
  await processWahaMessage(waha, failing, { sendText: async (msg) => void sent.push(msg) })
  assert.equal(await statusOf('cuota-agotada'), 'failed')
  const run = await m.AgentRun.findOne({ where: { tenantId }, order: [['id', 'DESC']] })
  assert.match(String(run!.error), /saturado/)
  assert.match(String((await m.WahaMessage.findOne({ where: { messageId: 'cuota-agotada' } }))!.botNote), /saturado/)
  assert.equal(sent.at(-1)!.text, WAHA_HOLDING_TEXT)
  setLlmClientForTests(llm)
})

test('Atención: herramientas según los módulos y sin prospectos duplicados por teléfono', async () => {
  assert.deepEqual(wahaTools([]), ['buscar_catalogo'])
  assert.deepEqual(wahaTools(['crm', 'appointments', 'ai_agents']), ['buscar_catalogo', 'buscar_clientes', 'registrar_prospecto', 'citas_de_cliente'])
  const tenantId = await clinicWithQuota()
  const port = createAgentDataPort(tenantId, { timezone: 'America/Costa_Rica' })
  const lead = { fullName: 'Laura Mora', email: null, phone: '+50688881234', source: 'whatsapp' as const, notes: 'Limpieza dental' }
  const first = await port.createLead(lead)
  const again = await port.createLead({ ...lead, notes: 'Pregunta de nuevo' })
  assert.equal(again.id, first.id)
  assert.equal(await m.Lead.count({ where: { tenantId, phone: '+50688881234' } }), 1)
})

test('Preguntas frecuentes: con su licencia el bot responde solo con el catálogo y gasta de ese agente', async () => {
  assert.deepEqual(wahaTools(['crm', 'appointments', 'ai_agents'], 'rag'), ['buscar_catalogo'])
  const hotel = await m.Tenant.findOne({ where: { slug: 'hotel-waha' } })
  await m.TenantModule.findOrCreate({ where: { tenantId: hotel!.id, moduleKey: 'ai_agents' }, defaults: { tenantId: hotel!.id, moduleKey: 'ai_agents', enabled: true } })
  const rag = await m.Agent.findOne({ where: { code: 'rag' } })
  await m.AgentLicense.create({ tenantId: hotel!.id, agentId: rag!.id, activeFrom: new Date(Date.now() - 1000) })
  assert.equal(await hook(event('faq1', 'hotel')), 204)
  assert.equal(await statusOf('faq1'), 'sent')
  const run = await m.AgentRun.findOne({ where: { tenantId: hotel!.id, trigger: 'whatsapp' }, order: [['id', 'DESC']] })
  assert.equal(String(run!.agentId), String(rag!.id))
})
