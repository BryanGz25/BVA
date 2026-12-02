import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { Sequelize } from 'sequelize'
process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.CORS_ORIGIN = 'http://localhost:5173'
process.env.MAIL_LOG = 'off'
delete process.env.SMTP_HOST
const { initModels } = await import('../src/models/index.js')
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')
const { signSessionToken } = await import('../src/utils/jwt.js')
const { devOutbox } = await import('../src/services/mailer.js')
const db = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(db)
let server: Server
let url: string
let sa: string
let ownerCookie: string
let memberCookie: string
let tenantId: string
let otherId: string
let ownerId: string
let memberId: string
async function cookie(kind: 'user' | 'super_admin', id: string, tenantId: string | null, role: string) {
  const session = await m.Session.start({ kind, subjectId: id, tenantId, ip: '127.0.0.1', userAgent: 'test' })
  return `${config.session.cookieName}=${signSessionToken({ subjectId: id, sessionId: session.id, kind, tenantId, role }, session.expiresAt, config.jwt)}`
}
async function api(method: string, path: string, auth = sa, body?: unknown) {
  const response = await fetch(`${url}/api${path}`, { method, headers: { cookie: auth, origin: config.corsOrigins[0]!, 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })
  return { status: response.status, body: await response.json() as any }
}
before(async () => {
  await db.sync({ force: true })
  tenantId = String((await m.Tenant.create({ slug: 'soporte', name: 'Empresa Soporte', status: 'active' })).id)
  otherId = String((await m.Tenant.create({ slug: 'otra', name: 'Otra empresa' })).id)
  const owner = await m.User.createUser({ tenantId, email: 'owner@test.cr', fullName: 'Dueña', password: 'ClaveSegura2026', role: 'owner' }, { rounds: 4 })
  const member = await m.User.createUser({ tenantId, email: 'member@test.cr', fullName: 'Persona', password: 'ClaveSegura2026' }, { rounds: 4 })
  ownerId = String(owner.id)
  memberId = String(member.id)
  const root = await m.SuperAdmin.createAdmin({ email: 'root@test.cr', fullName: 'Root', password: 'ClaveSegura2026' }, { rounds: 4 })
  sa = await cookie('super_admin', String(root.id), null, 'super_admin')
  ownerCookie = await cookie('user', ownerId, tenantId, 'owner')
  memberCookie = await cookie('user', memberId, tenantId, 'agent')
  const agent = await m.Agent.create({ code: 'rag', name: 'RAG' })
  for (const id of [tenantId, otherId]) await m.AgentRun.create({ tenantId: id, agentId: agent.id, trigger: 'user', inputSummary: 'Consulta', result: 'ok', output: { secreto: 'privado' }, steps: 1, promptTokens: 1, completionTokens: 1, durationMs: 1 })
  server = createApp().listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})
after(async () => { server.close(); await db.close() })
test('soporte: exige superadmin en las cuatro rutas', async () => {
  for (const [method, path, body] of [
    ['GET', '/admin/agent-runs', undefined],
    ['GET', `/admin/tenants/${tenantId}/users`, undefined],
    ['POST', `/admin/tenants/${tenantId}/users/${memberId}/password-link`, {}],
    ['PATCH', `/admin/tenants/${tenantId}/users/${memberId}`, { status: 'disabled' }],
  ] as const) assert.equal((await api(method, path, ownerCookie, body)).status, 403)
})
test('bitácora global: filtros, cursor, empresa y ausencia de output', async () => {
  const all = await api('GET', '/admin/agent-runs?limit=1')
  assert.equal(all.status, 200)
  assert.equal(all.body.runs.length, 1)
  assert.equal('output' in all.body.runs[0], false)
  assert.equal(all.body.runs[0].tenantName, 'Otra empresa')
  const page = await api('GET', `/admin/agent-runs?before=${all.body.runs[0].id}&tenantId=${tenantId}&agent=rag&result=ok`)
  assert.equal(page.body.runs.length, 1)
  assert.equal(page.body.runs[0].tenantName, 'Empresa Soporte')
  assert.equal((await api('GET', '/admin/agent-runs?result=otro')).status, 400)
  assert.equal((await api('GET', `/admin/agent-runs?tenantId=${otherId}&result=error`)).body.runs.length, 0)
})
test('usuarios: sin secretos, aislamiento y enlace solo por correo', async () => {
  const list = await api('GET', `/admin/tenants/${tenantId}/users`)
  assert.equal(list.body.users.length, 2)
  assert.equal(JSON.stringify(list.body).includes('passwordHash'), false)
  const sent = await api('POST', `/admin/tenants/${tenantId}/users/${memberId}/password-link`, sa, {})
  assert.equal(sent.status, 202)
  assert.deepEqual(sent.body, { ok: true })
  assert.match(devOutbox.find((mail) => mail.to === 'member@test.cr')!.text, /restablecer\?token=/)
  assert.equal((await api('POST', `/admin/tenants/${otherId}/users/${memberId}/password-link`, sa, {})).status, 404)
  const entries = await m.AuditLog.findAll({ where: { action: 'user.password_reset_sent' } })
  assert.equal(entries.length, 1)
  assert.equal(JSON.stringify(entries).includes('token='), false)
})
test('estado: protege último dueño, cierra sesiones y audita', async () => {
  assert.equal((await api('PATCH', `/admin/tenants/${tenantId}/users/${ownerId}`, sa, { status: 'disabled' })).status, 409)
  const path = `/admin/tenants/${tenantId}/users/${memberId}`
  assert.equal((await api('PATCH', path, sa, { status: 'disabled', role: 'owner' })).status, 400)
  assert.equal((await api('PATCH', path, sa, { status: 'disabled' })).status, 200)
  assert.equal((await api('GET', '/auth/me', memberCookie)).status, 401)
  const sessions = await m.Session.findAll({ where: { subjectId: memberId, kind: 'user' } })
  assert.ok(sessions.every((session) => session.revokedAt && session.revokedReason === 'user_disabled'))
  assert.equal((await api('PATCH', path, sa, { status: 'active' })).status, 200)
  assert.equal(await m.AuditLog.count({ where: { action: 'user.disable' } }), 1)
})

