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
const { setBroadcastPause } = await import('../src/controllers/adminEmailController.js')

/** Visitas, métricas del panel y correos de BVA a sus clientes. */
const db = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(db)
let server: Server
let url: string
let sa: string
let ownerCookie: string
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Costa_Rica' }).format(new Date())
const nextMonth = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10)

async function cookie(kind: 'user' | 'super_admin', id: string, tenantId: string | null, role: string) {
  const session = await m.Session.start({ kind, subjectId: id, tenantId, ip: '127.0.0.1', userAgent: 'test' })
  return `${config.session.cookieName}=${signSessionToken({ subjectId: id, sessionId: session.id, kind, tenantId, role }, session.expiresAt, config.jwt)}`
}
async function api(method: string, path: string, auth = sa, body?: unknown, agent = 'Mozilla/5.0') {
  const response = await fetch(`${url}/api${path}`, {
    method,
    headers: { cookie: auth, origin: config.corsOrigins[0]!, 'content-type': 'application/json', 'user-agent': agent },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await response.text()
  return { status: response.status, body: (text ? JSON.parse(text) : null) as any }
}
const waitFor = async (check: () => Promise<boolean>) => {
  for (let i = 0; i < 50; i++) {
    if (await check()) return
    await new Promise((resolve) => setTimeout(resolve, 20))
  }
  assert.fail('No terminó a tiempo')
}

before(async () => {
  await db.sync({ force: true })
  setBroadcastPause(0)
  const hotel = await m.Tenant.create({ slug: 'hotel-sol', name: 'Hotel Sol', status: 'active', industry: 'tourism' })
  const clinic = await m.Tenant.create({ slug: 'clinica', name: 'Clínica Norte', status: 'trial', industry: 'health' })
  await m.Tenant.create({ slug: 'cerrada', name: 'Cerrada', status: 'cancelled' })
  const owner = await m.User.createUser({ tenantId: hotel.id, email: 'Ana@Hotel.cr', fullName: 'Ana Mora', password: 'ClaveSegura2026', role: 'owner' }, { rounds: 4 })
  await m.User.createUser({ tenantId: hotel.id, email: 'staff@hotel.cr', fullName: 'Luis Staff', password: 'ClaveSegura2026', role: 'agent' }, { rounds: 4 })
  const doc = await m.User.createUser({ tenantId: clinic.id, email: 'dra@clinica.cr', fullName: 'Dra. Rojas', password: 'ClaveSegura2026', role: 'owner' }, { rounds: 4 })
  await m.Consent.create({ subjectKind: 'user', subjectId: doc.id, tenantId: clinic.id, document: 'marketing', version: 'v1', accepted: true })
  await m.Consent.create({ subjectKind: 'user', subjectId: owner.id, tenantId: hotel.id, document: 'marketing', version: 'v1', accepted: false })
  await m.Subscription.create({ tenantId: hotel.id, plan: 'growth', status: 'active', price: '30000', currentPeriodStart: today, currentPeriodEnd: nextMonth })
  await m.Subscription.create({ tenantId: clinic.id, plan: 'starter', status: 'trialing', price: '0', currentPeriodStart: today, currentPeriodEnd: nextMonth })
  const agent = await m.Agent.create({ code: 'citas', name: 'Recordatorio de citas' })
  for (const result of ['ok', 'revisar'] as const) {
    await m.AgentRun.create({ tenantId: hotel.id, agentId: agent.id, trigger: 'user', inputSummary: 'x', result, steps: 1, promptTokens: 100, completionTokens: 1, durationMs: 1 })
  }
  const root = await m.SuperAdmin.createAdmin({ email: 'root@test.cr', fullName: 'Root', password: 'ClaveSegura2026' }, { rounds: 4 })
  sa = await cookie('super_admin', String(root.id), null, 'super_admin')
  ownerCookie = await cookie('user', String(owner.id), String(hotel.id), 'owner')
  server = createApp().listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})
after(async () => {
  server.close()
  await db.close()
})

test('visitas: cuenta páginas públicas sin datos de la persona; ignora robots, zonas privadas y empresas falsas', async () => {
  for (const path of ['/servicios?utm=x', '/servicios/', '/sitio/hotel-sol', '/admin', '/sitio/no-existe']) {
    assert.equal((await api('POST', '/visits', '', { path })).status, 204)
  }
  await api('POST', '/visits', '', { path: '/servicios' }, 'Googlebot/2.1')
  assert.equal((await api('POST', '/visits', '', { path: '/correo@x.cr' })).status, 400)
  await waitFor(async () => (await m.PageVisit.sum('views')) === 3)
  const rows = await m.PageVisit.findAll({ order: [['path', 'ASC']] })
  assert.deepEqual(rows.map((r) => [r.site, r.path, r.views]), [['bva', '/servicios', 2], ['hotel-sol', '/sitio/hotel-sol', 1]])
})

test('métricas: solo para BVA; visitas, suscripciones y uso de IA', async () => {
  assert.equal((await api('GET', '/admin/metrics', ownerCookie)).status, 403)
  const res = await api('GET', '/admin/metrics')
  assert.equal(res.status, 200, JSON.stringify(res.body))
  const { visits, subscriptions, ai, people } = res.body
  assert.equal(visits.today, 3)
  assert.equal(visits.bva30, 2)
  assert.equal(visits.byDay.length, 30)
  assert.equal(visits.byDay.at(-1).views, 3)
  assert.deepEqual(visits.topPages, [{ path: '/servicios', views: 2 }])
  assert.deepEqual(visits.topSites, [{ slug: 'hotel-sol', name: 'Hotel Sol', views: 1 }])
  assert.deepEqual(subscriptions.byStatus, { active: 1, trialing: 1 })
  assert.equal(subscriptions.trialConversion, 50)
  assert.equal(ai.tenantsUsing30, 1)
  assert.equal(ai.runs30, 2)
  assert.deepEqual(ai.byResult, { ok: 1, revisar: 1 })
  assert.deepEqual(ai.topAgents, [{ code: 'citas', name: 'Recordatorio de citas', runs: 2 }])
  assert.equal(people.active, 3)
})

test('correos: filtra empresas y personas, respeta la publicidad autorizada y envía personalizado', async () => {
  assert.equal((await api('POST', '/admin/emails/preview', ownerCookie, {})).status, 403)
  // Por defecto: dueños de empresas activas y en prueba (no la cancelada ni el personal).
  const all = (await api('POST', '/admin/emails/preview', sa, {})).body
  assert.deepEqual([all.tenants, all.recipients], [2, 2])
  assert.deepEqual(all.sample.map((r: { email: string }) => r.email).sort(), ['ana@hotel.cr', 'dra@clinica.cr'])
  const tourism = (await api('POST', '/admin/emails/preview', sa, { audience: { industries: ['tourism'], roles: ['owner', 'agent'] } })).body
  assert.equal(tourism.recipients, 2)
  const plan = (await api('POST', '/admin/emails/preview', sa, { audience: { plans: ['starter'] } })).body
  assert.deepEqual(plan.sample.map((r: { email: string }) => r.email), ['dra@clinica.cr'])
  // Publicidad: Ana dijo que no.
  const marketing = (await api('POST', '/admin/emails/preview', sa, { purpose: 'marketing' })).body
  assert.deepEqual(marketing.sample.map((r: { email: string }) => r.email), ['dra@clinica.cr'])
  assert.equal((await api('POST', '/admin/emails/preview', sa, { audience: { roles: ['jefe'] } })).status, 400)

  devOutbox.length = 0
  const sent = await api('POST', '/admin/emails', sa, { subject: 'Novedades para {empresa}', body: 'Hola {nombre}:\n\nYa puede ver sus métricas en {sitio}/ingresar' })
  assert.equal(sent.status, 202, JSON.stringify(sent.body))
  await waitFor(async () => (await m.EmailBroadcast.findByPk(sent.body.broadcast.id))?.status === 'sent')
  const mail = devOutbox.find((m) => m.to === 'ana@hotel.cr')
  assert.equal(mail?.subject, 'Novedades para Hotel Sol')
  assert.match(String(mail?.text), /^Hola Ana:/)
  assert.match(String(mail?.text), /https?:\/\/[^\s{}]+\/ingresar/)
  const history = (await api('GET', '/admin/emails')).body
  assert.equal(history.items[0].sent, 2)
  assert.equal((await api('POST', '/admin/emails', sa, { subject: 'x', body: 'corto' })).status, 400)
  const logs = await m.AuditLog.findAll({ where: { action: 'email.broadcast' } })
  assert.equal(logs.length, 1)
})

test('búsqueda general: empresas, personas y nada de solicitudes hechas a una empresa', async () => {
  await m.ClientRequest.create({ tenantId: null, type: 'contact', name: 'Hotelera Lima', email: 'lima@x.cr', source: 'web' })
  const hotel = await m.Tenant.findOne({ where: { slug: 'hotel-sol' } })
  await m.ClientRequest.create({ tenantId: hotel!.id, type: 'contact', name: 'Hotel huésped', email: 'huesped@x.cr', source: 'web' })
  assert.equal((await api('GET', '/admin/search?q=hotel', ownerCookie)).status, 403)
  assert.equal((await api('GET', '/admin/search?q=h')).status, 400)
  const found = (await api('GET', '/admin/search?q=hotel')).body
  assert.deepEqual(found.tenants.map((t: { name: string }) => t.name), ['Hotel Sol'])
  assert.deepEqual(found.users.map((u: { email: string }) => u.email).sort(), ['ana@hotel.cr', 'staff@hotel.cr'])
  assert.equal(found.users[0].tenant, 'Hotel Sol')
  assert.deepEqual(found.requests.map((r: { name: string }) => r.name), ['Hotelera Lima'])
})

test('exportar: CSV con tildes, sin contraseñas, sin fórmulas y en la bitácora', async () => {
  const response = await fetch(`${url}/api/admin/export?tipo=usuarios`, { headers: { cookie: sa, origin: config.corsOrigins[0]! } })
  assert.equal(response.status, 200)
  assert.match(String(response.headers.get('content-disposition')), /usuarios-\d{4}-\d{2}-\d{2}\.csv/)
  const csv = await response.text()
  assert.ok(csv.replace(/^\uFEFF/, '').startsWith('"Empresa","Nombre","Correo"'), csv.slice(0, 80))
  assert.match(csv, /"Hotel Sol","Ana Mora","ana@hotel.cr","Dueño","Activo"/)
  assert.doesNotMatch(csv, /\$2[aby]\$/)
  assert.equal((await api('GET', '/admin/export?tipo=clientes')).status, 400)
  assert.equal((await fetch(`${url}/api/admin/export?tipo=empresas`, { headers: { cookie: ownerCookie, origin: config.corsOrigins[0]! } })).status, 403)
  const exported = await m.AuditLog.findAll({ where: { action: 'crm.export', entityType: 'usuarios' } })
  assert.equal(exported.length, 1)
})

test('empresas: filtros, orden, uso y resumen de una empresa', async () => {
  const hotel = (await m.Tenant.findOne({ where: { slug: 'hotel-sol' } }))!
  await m.PageVisit.create({ day: today, site: 'hotel-sol', tenantId: hotel.id, path: '/sitio/hotel-sol/prueba-resumen', views: 4 })

  const byName = await api('GET', '/admin/tenants?sort=name')
  assert.equal(byName.status, 200)
  assert.deepEqual(byName.body.items.map((t: any) => t.slug), ['cerrada', 'clinica', 'hotel-sol'])
  const row = byName.body.items.find((t: any) => t.slug === 'hotel-sol')
  // La prueba de visitas ya sumó vistas a este sitio: aquí se suman 4 más.
  assert.equal(row.usage.users, 2)
  assert.equal(row.usage.aiRuns30, 2)
  assert.ok(row.usage.visits30 >= 4)

  const tourism = await api('GET', '/admin/tenants?industry=tourism')
  assert.deepEqual(tourism.body.items.map((t: any) => t.slug), ['hotel-sol'])
  const growth = await api('GET', '/admin/tenants?plan=growth')
  assert.deepEqual(growth.body.items.map((t: any) => t.slug), ['hotel-sol'])
  const noPlan = await api('GET', '/admin/tenants?plan=none')
  assert.deepEqual(noPlan.body.items.map((t: any) => t.slug), ['cerrada'])
  const pending = await api('GET', '/admin/tenants?billing=pending')
  assert.equal(pending.body.total, 0)
  assert.equal((await api('GET', '/admin/tenants?sort=raro')).status, 400)

  const legal = await api('PATCH', `/admin/tenants/${hotel.id}`, sa, { legalName: 'Hotel Sol S.A.', legalId: '3-101-123456', billingEmail: 'Pagos@Hotel.cr' })
  assert.equal(legal.status, 200)
  assert.equal(legal.body.tenant.legalName, 'Hotel Sol S.A.')
  assert.equal(legal.body.tenant.billingEmail, 'pagos@hotel.cr')
  assert.equal((await api('PATCH', `/admin/tenants/${hotel.id}`, sa, { legalId: 'abc' })).status, 400)

  const overview = await api('GET', `/admin/tenants/${hotel.id}/overview`)
  assert.equal(overview.status, 200)
  assert.equal(overview.body.overview.people.active, 2)
  assert.equal(overview.body.overview.visits.last30, row.usage.visits30)
  assert.equal(overview.body.overview.visits.byDay.length, 30)
  assert.equal(overview.body.overview.ai.runs30, 2)
  assert.equal(overview.body.overview.openSessions, 1)
  assert.equal((await api('GET', `/admin/tenants/${hotel.id}/overview`, ownerCookie)).status, 403)
})
