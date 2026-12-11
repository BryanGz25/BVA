import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { Sequelize } from 'sequelize'
process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.CORS_ORIGIN = 'http://localhost:5173'
process.env.MAIL_LOG = 'off'
const { initModels } = await import('../src/models/index.js')
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')
const { signSessionToken } = await import('../src/utils/jwt.js')

/** Acciones en lote sobre empresas y tickets en «Por atender». */
const db = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(db)
let server: Server
let url: string
const auth: Record<string, string> = {}
const ids: Record<string, string> = {}

async function cookie(id: string) {
  const session = await m.Session.start({ kind: 'super_admin', subjectId: id, tenantId: null, ip: '127.0.0.1', userAgent: 'test' })
  return `${config.session.cookieName}=${signSessionToken({ subjectId: id, sessionId: session.id, kind: 'super_admin', tenantId: null, role: 'super_admin' }, session.expiresAt, config.jwt)}`
}
async function api(method: string, path: string, who: string, body?: unknown) {
  const response = await fetch(`${url}/api${path}`, {
    method,
    headers: { cookie: auth[who] ?? '', origin: config.corsOrigins[0]!, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await response.text()
  return { status: response.status, body: (text ? JSON.parse(text) : null) as any }
}

before(async () => {
  await db.sync({ force: true })
  for (const adminRole of ['support', 'readonly'] as const) {
    const admin = await m.SuperAdmin.createAdmin({ email: `${adminRole}@bva.cr`, fullName: adminRole, password: 'ClaveSegura2026', adminRole }, { rounds: 4 })
    auth[adminRole] = await cookie(String(admin.id))
  }
  for (const slug of ['uno', 'dos', 'tres']) ids[slug] = String((await m.Tenant.create({ slug, name: slug, status: 'active' })).id)
  ids.bva = String((await m.Tenant.create({ slug: 'bva', name: 'BVA', status: 'active', isPlatform: true })).id)
  const owner = await m.User.createUser({ tenantId: ids.uno, email: 'duena@uno.cr', password: 'ClaveSegura2026', fullName: 'Dueña', role: 'owner' }, { rounds: 4 })
  ids.owner = String(owner.id)
  await m.Session.start({ kind: 'user', subjectId: ids.owner, tenantId: ids.uno, ip: '127.0.0.1', userAgent: 'test' })
  const now = new Date()
  await m.SupportTicket.create({ tenantId: ids.uno, createdBy: ids.owner, subject: 'Ayuda', category: 'other', lastMessageAt: now, awaitingSince: new Date(now.getTime() - 48 * 3_600_000) })
  await m.SupportTicket.create({ tenantId: ids.uno, createdBy: ids.owner, subject: 'Otra', category: 'other', lastMessageAt: now, awaitingSince: now })
  server = createApp().listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})
after(async () => {
  await new Promise((resolve) => server.close(resolve))
  await db.close()
})

test('lote: suspende varias empresas a la vez, cierra sus sesiones y nunca toca la de BVA', async () => {
  const body = { ids: [ids.uno, ids.dos, ids.bva], status: 'suspended', statusReason: 'Pago atrasado' }
  assert.equal((await api('POST', '/admin/tenants/bulk-status', 'readonly', body)).status, 403)
  assert.equal((await api('POST', '/admin/tenants/bulk-status', 'support', { ...body, ids: [] })).status, 400)
  assert.equal((await api('POST', '/admin/tenants/bulk-status', 'support', { ...body, ids: [ids.uno, '999'] })).status, 404)
  const done = await api('POST', '/admin/tenants/bulk-status', 'support', body)
  assert.equal(done.status, 200)
  assert.deepEqual(done.body, { updated: 2, skipped: 1 })
  const after = await m.Tenant.findAll({ order: [['id', 'ASC']] })
  assert.deepEqual(after.map((t) => [t.slug, t.status]), [['uno', 'suspended'], ['dos', 'suspended'], ['tres', 'active'], ['bva', 'active']])
  assert.equal(after[0]!.statusReason, 'Pago atrasado')
  assert.equal(await m.Session.count({ where: { tenantId: ids.uno, revokedAt: null } }), 0)
  assert.equal(await m.AuditLog.count({ where: { action: 'tenant.update' } }), 2)
  // Repetirlo no cambia nada.
  assert.deepEqual((await api('POST', '/admin/tenants/bulk-status', 'support', body)).body, { updated: 0, skipped: 3 })
})

test('resumen: «Por atender» cuenta los tickets por responder y los atrasados', async () => {
  const dashboard = await api('GET', '/admin/dashboard', 'readonly')
  assert.equal(dashboard.status, 200)
  assert.equal(dashboard.body.attention.openTickets, 2)
  assert.equal(dashboard.body.attention.overdueTickets, 1)
})

test('empresas: BVA no sale como cliente; va aparte, como una sola empresa con sus socios', async () => {
  for (const [email, fullName] of [['angel@bva.cr', 'Angel'], ['bryan@bva.cr', 'Bryan'], ['victor@bva.cr', 'Víctor']]) {
    await m.User.createUser({ tenantId: ids.bva, email, password: 'ClaveSegura2026', fullName, role: 'owner' }, { rounds: 4 })
  }
  const list = await api('GET', '/admin/tenants', 'readonly')
  assert.equal(list.status, 200)
  assert.ok(list.body.items.every((t: { slug: string; isPlatform: boolean }) => t.slug !== 'bva' && t.isPlatform === false))
  assert.equal(list.body.total, 3)
  assert.equal(list.body.platform.slug, 'bva')
  assert.deepEqual(list.body.platform.partners.map((p: { fullName: string }) => p.fullName), ['Angel', 'Bryan', 'Víctor'])
  // Los socios no se cuentan como tres empresas en el resumen.
  assert.equal((await api('GET', '/admin/dashboard', 'readonly')).body.tenants.total, 3)
})
