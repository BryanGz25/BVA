import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { Sequelize } from 'sequelize'

process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS ??= '4'

const { initModels } = await import('../src/models/index.js')
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')
const { signSessionToken } = await import('../src/utils/jwt.js')

const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(sequelize)

let server: Server
let baseUrl = ''
const auth = {} as Record<'owner' | 'agent' | 'viewer' | 'other', string>
const ids = {} as Record<'review' | 'sent' | 'failed' | 'otherMsg', string>

async function cookie(id: unknown, tenantId: unknown, role: string): Promise<string> {
  const session = await m.Session.start({ kind: 'user', subjectId: String(id), tenantId: String(tenantId), ip: '127.0.0.1', userAgent: 'test' })
  return `${config.session.cookieName}=${signSessionToken({ subjectId: String(id), sessionId: session.id, kind: 'user', tenantId: String(tenantId), role }, session.expiresAt, config.jwt)}`
}

async function api(method: string, path: string, who: keyof typeof auth, body?: unknown) {
  const response = await fetch(`${baseUrl}/api${path}`, {
    method,
    headers: { 'content-type': 'application/json', cookie: auth[who], origin: config.corsOrigins[0] },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return { status: response.status, body: (await response.json()) as Record<string, any> }
}

before(async () => {
  await sequelize.sync({ force: true })
  const clinic = await m.Tenant.create({ slug: 'clinica-whatsapp', name: 'Clínica', status: 'active' })
  const other = await m.Tenant.create({ slug: 'otra-empresa', name: 'Otra', status: 'active' })
  await m.TenantModule.create({ tenantId: clinic.id, moduleKey: 'ai_agents', enabled: true })
  const user = (tenantId: unknown, email: string, role: string) =>
    m.User.createUser({ tenantId: String(tenantId), email, password: 'ClaveSegura2026', fullName: `Persona ${role}`, role }, { rounds: 4 })
  const owner = await user(clinic.id, 'duena@clinica.cr', 'owner')
  const agent = await user(clinic.id, 'colab@clinica.cr', 'agent')
  const viewer = await user(clinic.id, 'auditor@clinica.cr', 'viewer')
  const otherOwner = await user(other.id, 'dueno@otra.cr', 'owner')
  Object.assign(auth, {
    owner: await cookie(owner.id, clinic.id, 'owner'),
    agent: await cookie(agent.id, clinic.id, 'agent'),
    viewer: await cookie(viewer.id, clinic.id, 'viewer'),
    other: await cookie(otherOwner.id, other.id, 'owner'),
  })
  const message = (tenantId: unknown, messageId: string, status: string, text: string) =>
    m.WahaMessage.create({ tenantId: String(tenantId), session: 'default', messageId, chatId: '50688887777@c.us', text, status: status as 'review' })
  ids.sent = String((await message(clinic.id, 'm1', 'sent', 'Horario?')).id)
  ids.review = String((await message(clinic.id, 'm2', 'review', 'Quiero cambiar mi cita')).id)
  ids.failed = String((await message(clinic.id, 'm3', 'failed', 'Hola')).id)
  ids.otherMsg = String((await message(other.id, 'm4', 'review', 'Mensaje de otra empresa')).id)
  server = createApp({ waha: null }).listen(0)
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

after(async () => {
  server.close()
  await sequelize.close()
})

test('por defecto muestra solo lo que el bot no respondió, sin datos internos de WAHA', async () => {
  const list = await api('GET', '/waha/messages', 'agent')
  assert.equal(list.status, 200)
  assert.deepEqual(list.body.items.map((i: { id: string }) => i.id).sort(), [ids.review, ids.failed].sort())
  assert.equal(list.body.toAttend, 2)
  const item = list.body.items[0]
  assert.equal(item.answered, false)
  assert.equal(item.chatId, '50688887777@c.us')
  assert.equal('session' in item || 'messageId' in item, false)
  const all = await api('GET', '/waha/messages?view=all', 'owner')
  assert.equal(all.body.items.length, 3)
  assert.equal(all.body.items.find((i: { id: string }) => i.id === ids.sent).answered, true)
  assert.equal((await api('GET', '/waha/messages?view=otra', 'owner')).status, 400)
})

test('marcar atendido guarda quién y cuándo, sin cambiar el estado del bot, y se puede deshacer', async () => {
  const done = await api('PATCH', `/waha/messages/${ids.review}`, 'agent', { handled: true })
  assert.equal(done.status, 200)
  assert.equal(done.body.message.handledBy, 'Persona agent')
  assert.ok(done.body.message.handledAt)
  assert.equal(done.body.message.status, 'review')
  const attend = await api('GET', '/waha/messages', 'owner')
  assert.equal(attend.body.toAttend, 1)
  assert.deepEqual(attend.body.items.map((i: { id: string }) => i.id), [ids.failed])
  const handled = await api('GET', '/waha/messages?view=handled', 'owner')
  assert.deepEqual(handled.body.items.map((i: { id: string }) => i.id), [ids.review])
  assert.ok(await m.AuditLog.findOne({ where: { action: 'waha_message.handle' } }))

  const reopened = await api('PATCH', `/waha/messages/${ids.review}`, 'owner', { handled: false })
  assert.equal(reopened.body.message.handledAt, null)
  assert.equal(reopened.body.message.handledBy, null)
  assert.equal((await api('GET', '/waha/messages', 'owner')).body.toAttend, 2)
  assert.equal((await api('PATCH', `/waha/messages/${ids.review}`, 'owner', { handled: 'sí' })).status, 400)
})

test('el auditor no ve la bandeja y una empresa no toca los mensajes de otra', async () => {
  assert.equal((await api('GET', '/waha/messages', 'viewer')).status, 403)
  assert.equal((await api('PATCH', `/waha/messages/${ids.review}`, 'viewer', { handled: true })).status, 403)
  assert.equal((await api('PATCH', `/waha/messages/${ids.otherMsg}`, 'owner', { handled: true })).status, 404)
  const mine = await api('GET', '/waha/messages?view=all', 'other')
  assert.deepEqual(mine.body.items.map((i: { id: string }) => i.id), [ids.otherMsg])
})

test('el inicio del panel cuenta lo que falta atender solo con el módulo de agentes', async () => {
  const stats = await api('GET', '/tenant/stats', 'owner')
  assert.equal(stats.status, 200)
  assert.deepEqual(stats.body.stats.whatsapp, { toAttend: 2 })
  const other = await api('GET', '/tenant/stats', 'other')
  assert.equal(other.body.stats.whatsapp, undefined)
})
