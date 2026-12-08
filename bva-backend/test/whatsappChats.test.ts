import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { Sequelize } from 'sequelize'

process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS ??= '4'
process.env.AGENTS_LLM_API_KEY = ''
process.env.WAHA_WEBHOOK_SECRET = 'clave-hmac-de-waha-para-las-pruebas-chats'
process.env.WAHA_BASE_URL = 'http://waha:3000'
process.env.WAHA_API_KEY = 'clave-api'

const { initModels } = await import('../src/models/index.js')
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')
const { signSessionToken } = await import('../src/utils/jwt.js')
const { WAHA_MEDIA_TEXT } = await import('bva-agents')
const { processWahaMessage, receiveSignedWaha } = await import('../src/services/wahaService.js')
const { setChatSenderForTests } = await import('../src/services/wahaChats.js')
const { syncAgentCatalog } = await import('../src/services/agentService.js')

const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(sequelize)
const waha = config.waha!

/** WAHA simulado: lo que se envió y un id como el que devuelve WAHA. */
const sent: { session: string; chatId: string; text: string }[] = []
const sender = {
  async sendText(target: { session: string; chatId: string; text: string }) {
    sent.push(target)
    return { id: `true_${target.chatId}_${sent.length}` }
  },
}
setChatSenderForTests(sender)

let server: Server
let baseUrl = ''
const auth = {} as Record<'agent' | 'viewer' | 'other', string>
let clinicId = ''
const SESSION = 'bva-chats'
const CHAT = '50688887777@c.us'

async function cookie(id: unknown, tenantId: unknown, role: string): Promise<string> {
  const session = await m.Session.start({ kind: 'user', subjectId: String(id), tenantId: String(tenantId), ip: '127.0.0.1', userAgent: 'test' })
  return `${config.session.cookieName}=${signSessionToken({ subjectId: String(id), sessionId: session.id, kind: 'user', tenantId: String(tenantId), role }, session.expiresAt, config.jwt)}`
}

async function api(method: string, path: string, who: keyof typeof auth, body?: unknown) {
  const response = await fetch(`${baseUrl}/api${path}`, {
    method,
    headers: { 'content-type': 'application/json', cookie: auth[who], origin: config.corsOrigins[0]! },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return { status: response.status, body: (await response.json()) as Record<string, any> }
}

/** Evento firmado como lo manda WAHA con `message.any`. */
const deliver = (payload: Record<string, unknown>) => {
  const raw = Buffer.from(JSON.stringify({ event: 'message.any', session: SESSION, payload }))
  return receiveSignedWaha(waha, raw, createHmac('sha512', waha.secret).update(raw).digest('hex'))
}
const incoming = (id: string, body: string, extra: Record<string, unknown> = {}) =>
  deliver({ id, from: CHAT, fromMe: false, body, _data: { Info: { PushName: 'Ana Pérez' } }, ...extra })

before(async () => {
  await sequelize.sync({ force: true })
  const clinic = await m.Tenant.create({ slug: 'clinica-chats', name: 'Clínica', status: 'active' })
  const other = await m.Tenant.create({ slug: 'otra-chats', name: 'Otra', status: 'active' })
  clinicId = String(clinic.id)
  await m.WahaSession.create({ tenantId: clinic.id, session: SESSION, enabled: true })
  await m.WahaRule.create({ tenantId: clinic.id, contains: 'horario', reply: 'Abrimos de 8 a 5.' })
  // El bot responde solo con el módulo de agentes y la licencia del agente de atención.
  await syncAgentCatalog()
  await m.TenantModule.create({ tenantId: clinic.id, moduleKey: 'ai_agents', enabled: true })
  const atencion = await m.Agent.findOne({ where: { code: 'atencion' } })
  await m.AgentLicense.create({ tenantId: clinic.id, agentId: atencion!.id, activeFrom: new Date(Date.now() - 1000) })
  const user = (tenantId: unknown, email: string, role: string) =>
    m.User.createUser({ tenantId: String(tenantId), email, password: 'ClaveSegura2026', fullName: `Persona ${role}`, role }, { rounds: 4 })
  Object.assign(auth, {
    agent: await cookie((await user(clinic.id, 'colab@clinica.cr', 'agent')).id, clinic.id, 'agent'),
    viewer: await cookie((await user(clinic.id, 'auditor@clinica.cr', 'viewer')).id, clinic.id, 'viewer'),
    other: await cookie((await user(other.id, 'dueno@otra.cr', 'owner')).id, other.id, 'owner'),
  })
  server = createApp().listen(0)
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

after(async () => {
  setChatSenderForTests(null)
  server.close()
  await sequelize.close()
})

test('la respuesta del bot queda en el chat y su eco de WAHA no se repite', async () => {
  const [message] = await incoming('in-1', '¿Cuál es el horario?')
  assert.ok(message)
  await processWahaMessage(waha, message, sender)
  assert.deepEqual(sent.map((s) => s.text), ['Abrimos de 8 a 5.'])
  // WAHA avisa del mensaje propio: ya estaba guardado como del bot.
  assert.equal((await deliver({ id: 'eco-1', from: '50600000000@c.us', to: CHAT, fromMe: true, body: 'Abrimos de 8 a 5.' })).length, 0)
  const rows = await m.WahaMessage.findAll({ where: { chatId: CHAT }, order: [['id', 'ASC']] })
  assert.deepEqual(rows.map((r) => [r.direction, r.sender, r.status]), [['in', 'customer', 'sent'], ['out', 'bot', 'sent']])
  assert.equal(rows[0]!.contactName, 'Ana Pérez')
})

test('lo que se escribe desde el teléfono y los adjuntos aparecen en el chat', async () => {
  await deliver({ id: 'tel-1', from: '50600000000@c.us', to: CHAT, fromMe: true, body: 'Le escribo desde la clínica' })
  const stored = await incoming('in-2', '', { hasMedia: true })
  assert.equal(stored.length, 0, 'un adjunto no se manda al bot')
  const media = await m.WahaMessage.findOne({ where: { messageId: 'in-2' } })
  assert.equal(media?.text, WAHA_MEDIA_TEXT)
  assert.equal(media?.status, 'review')
  const phone = await m.WahaMessage.findOne({ where: { messageId: 'tel-1' } })
  assert.equal(phone?.sender, 'phone')
})

test('lista de chats con nombre, último mensaje y lo que falta atender', async () => {
  const list = await api('GET', '/waha/chats', 'agent')
  assert.equal(list.status, 200)
  assert.equal(list.body.chats.length, 1)
  const [chat] = list.body.chats
  assert.equal(chat.chatId, CHAT)
  assert.equal(chat.name, 'Ana Pérez')
  assert.equal(chat.toAttend, 1, 'el adjunto espera a una persona')
  assert.equal(chat.botPaused, false)
  assert.equal((await api('GET', '/waha/chats', 'viewer')).status, 403)
  assert.deepEqual((await api('GET', '/waha/chats', 'other')).body.chats, [])
})

test('una persona responde desde el panel: sale por el número, pausa el bot y atiende lo pendiente', async () => {
  const path = `/waha/chats/${encodeURIComponent(CHAT)}`
  assert.equal((await api('POST', `/waha/chats/${encodeURIComponent('no-es-chat')}/messages`, 'agent', { text: 'x' })).status, 400)
  assert.equal((await api('POST', `${path}/messages`, 'other', { text: 'Hola' })).status, 404, 'otra empresa no ve ese chat')
  const reply = await api('POST', `${path}/messages`, 'agent', { text: 'Ya vi la foto, gracias.' })
  assert.equal(reply.status, 201)
  assert.deepEqual(sent.at(-1), { session: SESSION, chatId: CHAT, text: 'Ya vi la foto, gracias.' })
  assert.equal(reply.body.botPaused, true)
  const last = reply.body.messages.at(-1)
  assert.deepEqual([last.direction, last.sender, last.text], ['out', 'person', 'Ya vi la foto, gracias.'])
  assert.equal((await api('GET', '/waha/chats', 'agent')).body.chats[0].toAttend, 0)

  // Con el bot en pausa, el siguiente mensaje queda para la persona.
  const before = sent.length
  const [next] = await incoming('in-3', '¿Y el horario del sábado?')
  await processWahaMessage(waha, next!, sender)
  assert.equal(sent.length, before)
  assert.equal((await m.WahaMessage.findOne({ where: { messageId: 'in-3' } }))?.status, 'disabled')

  const resumed = await api('PATCH', path, 'agent', { botPaused: false, handled: true })
  assert.equal(resumed.status, 200)
  assert.equal(resumed.body.botPaused, false)
  assert.equal((await api('PATCH', path, 'agent', { handled: false })).status, 400)
  const page = await api('GET', `${path}/messages`, 'agent')
  assert.equal(page.body.messages.find((msg: { text: string }) => msg.text === '¿Y el horario del sábado?').handled, true)
  const entries = await m.AuditLog.findAll({ where: { action: ['whatsapp.reply', 'whatsapp.chat'] } })
  assert.equal(entries.length, 2)
  assert.ok(!JSON.stringify(entries.map((e) => e.metadata)).includes('foto'), 'la bitácora no guarda el texto')
})
