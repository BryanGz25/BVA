import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { Sequelize } from 'sequelize'
import type { LlmClient, LlmResponse } from 'bva-agents'

const folder = mkdtempSync(join(tmpdir(), 'bva-archivos-'))
process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS ??= '4'
process.env.CORS_ORIGIN = 'http://localhost:5173'
process.env.AGENTS_LLM_API_KEY = ''
process.env.FILES_DIR = folder

const { initModels } = await import('../src/models/index.js')
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')
const { signSessionToken } = await import('../src/utils/jwt.js')
const { setLlmClientForTests, syncAgentCatalog } = await import('../src/services/agentService.js')
const { addCycle } = await import('../src/services/billingService.js')
const { safeName } = await import('../src/services/fileStorage.js')

const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(sequelize)

type Who = 'sa' | 'owner' | 'admin' | 'agent' | 'agent2' | 'viewer' | 'other'
const auth = {} as Record<Who, string>
const ids = {} as Record<'company' | 'other' | 'bva' | 'agent', string>
let server: Server
let baseUrl = ''

async function cookie(kind: 'user' | 'super_admin', id: unknown, tenantId: unknown, role: string): Promise<string> {
  const tenant = tenantId === null ? null : String(tenantId)
  const session = await m.Session.start({ kind, subjectId: String(id), tenantId: tenant, ip: '127.0.0.1', userAgent: 'test' })
  const token = signSessionToken({ subjectId: String(id), sessionId: session.id, kind, tenantId: tenant, role }, session.expiresAt, config.jwt)
  return `${config.session.cookieName}=${token}`
}

async function api(method: string, path: string, who?: Who, body?: unknown) {
  const response = await fetch(`${baseUrl}/api${path}`, {
    method,
    headers: { 'content-type': 'application/json', origin: config.corsOrigins[0]!, ...(who ? { cookie: auth[who] } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const raw = Buffer.from(await response.arrayBuffer())
  const json = response.headers.get('content-type')?.includes('application/json') && !response.headers.get('content-disposition')
  return { status: response.status, headers: response.headers, raw, body: json && raw.length ? JSON.parse(raw.toString()) : null }
}

const llm: LlmClient = {
  async chat(request): Promise<LlmResponse> {
    const done = request.messages.some((msg) => msg.role === 'tool')
    const input = JSON.stringify(request.messages.filter((msg) => msg.role === 'user'))
    const range = /desde\D+(\d{4}-\d{2}-\d{2})\D+hasta\D+(\d{4}-\d{2}-\d{2})/.exec(input)
    const call = done
      ? { name: 'entregar_resultado', args: { clientes: ['Empresa Uno', 'Empresa Dos'].map((empresa) => ({ empresa, riesgo: 'bajo', motivo: 'ok', accion: 'ninguna' })), resumen: 'Todo bien' } }
      : { name: 'estado_clientes', args: { desde: range?.[1], hasta: range?.[2] } }
    return {
      message: { content: null, tool_calls: [{ id: 'x', type: 'function', function: { name: call.name, arguments: JSON.stringify(call.args) } }] },
      usage: { promptTokens: 1, completionTokens: 1, cacheHitTokens: 0 },
    }
  },
}

before(async () => {
  await sequelize.sync({ force: true })
  await syncAgentCatalog()
  const company = await m.Tenant.create({ slug: 'empresa-uno', name: 'Empresa Uno', status: 'active' })
  const other = await m.Tenant.create({ slug: 'empresa-dos', name: 'Empresa Dos', status: 'active' })
  const bva = await m.Tenant.create({ slug: 'bva', name: 'BVA', status: 'active', isPlatform: true })
  for (const tenantId of [company.id, other.id]) {
    for (const moduleKey of ['campaigns', 'ai_agents']) await m.TenantModule.create({ tenantId, moduleKey, enabled: true })
  }
  const user = async (who: Who, tenantId: unknown, role: string) => {
    const row = await m.User.createUser({ tenantId: tenantId as string, email: `${who}@correo.cr`, password: 'ClaveSegura2026', fullName: `Persona ${who}`, role }, { rounds: 4 })
    auth[who] = await cookie('user', row.id, tenantId, role)
    return row
  }
  await user('owner', company.id, 'owner')
  await user('admin', company.id, 'admin')
  const agent = await user('agent', company.id, 'agent')
  await user('agent2', company.id, 'agent')
  await user('viewer', company.id, 'viewer')
  await user('other', other.id, 'owner')
  const sa = await m.SuperAdmin.createAdmin({ email: 'root@bva.cr', password: 'ClaveMuyLarga2026!', fullName: 'Root' }, { rounds: 4 })
  auth.sa = await cookie('super_admin', sa.id, null, 'super_admin')
  Object.assign(ids, { company: String(company.id), other: String(other.id), bva: String(bva.id), agent: String(agent.id) })
  server = createApp({ rateLimits: { global: 10_000, admin: 10_000 } }).listen(0)
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

after(async () => {
  setLlmClientForTests(null)
  server.close()
  await sequelize.close()
  rmSync(folder, { recursive: true, force: true })
})

test('legal: el super administrador publica versiones y cualquiera lee la vigente', async () => {
  assert.equal((await api('GET', '/public/legal/terminos')).status, 404)
  assert.equal((await api('GET', '/public/legal/otro')).status, 404)
  const doc = { version: '2026-12-01', title: 'Términos', body: 'Texto uno' }
  assert.equal((await api('PUT', '/admin/legal/terminos', 'owner', doc)).status, 403)
  assert.equal((await api('PUT', '/admin/legal/terminos', 'sa', doc)).status, 201)
  assert.equal((await api('PUT', '/admin/legal/terminos', 'sa', doc)).status, 409)
  assert.equal((await api('PUT', '/admin/legal/terminos', 'sa', { ...doc, version: '2026-12-02', body: 'Texto dos' })).status, 201)
  const current = await api('GET', '/public/legal/terminos')
  assert.equal(current.body.body, 'Texto dos')
  assert.equal((await api('GET', '/admin/legal', 'sa')).body.items.length, 2)
  assert.ok(await m.AuditLog.findOne({ where: { action: 'legal.publish' } }))
})

test('roles: solo lectura para dueño, administrador, auditor y super administrador', async () => {
  for (const who of ['owner', 'admin', 'viewer'] as const) assert.equal((await api('GET', '/roles', who)).status, 200)
  assert.equal((await api('GET', '/roles', 'agent')).status, 403)
  assert.equal((await api('GET', '/roles')).status, 401)
  const reply = await api('GET', '/admin/roles', 'sa')
  assert.deepEqual(reply.body.roles.map((r: { code: string }) => r.code), ['SA', 'AD', 'CO', 'CL', 'AU'])
  assert.deepEqual(reply.body.roles[3].roles, [])
})

test('PATCH /users/:id/role solo cambia el rol', async () => {
  const path = `/users/${ids.agent}/role`
  assert.equal((await api('PATCH', path, 'agent', { role: 'admin' })).status, 403)
  assert.equal((await api('PATCH', path, 'other', { role: 'viewer' })).status, 404)
  assert.equal((await api('PATCH', path, 'owner', { fullName: 'Otro' })).status, 400)
  const reply = await api('PATCH', path, 'owner', { role: 'agent', status: 'disabled' })
  assert.equal(reply.status, 200)
  assert.equal(reply.body.user.status, 'active')
})

test('suscripciones: una vigente por empresa, pagos que renuevan una sola vez e ingresos', async () => {
  const today = new Date().toISOString().slice(0, 10)
  const input = { tenantId: ids.company, plan: 'growth', price: 30000, status: 'active', currentPeriodStart: '2026-01-31', currentPeriodEnd: '2026-02-28' }
  assert.equal((await api('POST', '/admin/subscriptions', 'owner', input)).status, 403)
  assert.equal((await api('POST', '/admin/subscriptions', 'sa', { ...input, currentPeriodEnd: '2025-01-01' })).status, 400)
  const created = await api('POST', '/admin/subscriptions', 'sa', input)
  assert.equal(created.status, 201, JSON.stringify(created.body))
  assert.equal((await api('POST', '/admin/subscriptions', 'sa', input)).status, 409)
  const id = created.body.subscription.id
  const pay = (body: object) => api('POST', `/admin/subscriptions/${id}/payments`, 'sa', body)
  assert.equal((await pay({ amount: 0, method: 'sinpe' })).status, 400)
  // Solo SINPE Móvil o transferencia bancaria.
  assert.equal((await pay({ amount: 30000, method: 'card' })).status, 400)
  assert.equal((await pay({ amount: 30000, method: 'cash' })).status, 400)
  assert.equal((await pay({ amount: 30000, method: 'sinpe', status: 'pending', renew: true })).status, 400)
  const pending = await pay({ amount: 30000, method: 'sinpe', status: 'pending', reference: 'C-1', paidOn: today })
  assert.equal(pending.status, 201)
  assert.equal((await pay({ amount: 30000, method: 'sinpe', reference: 'C-1' })).status, 409)

  const resolve = () => api('PATCH', `/admin/payments/${pending.body.payment.id}`, 'sa', { status: 'paid', renew: true })
  const results = [await resolve(), await resolve()]
  assert.deepEqual(results.map((r) => r.status), [200, 409])
  assert.equal((await m.Subscription.findByPk(id))!.currentPeriodEnd, '2026-03-28')

  const report = (await api('GET', '/admin/revenue', 'sa')).body.currencies.find((c: { currency: string }) => c.currency === 'CRC')
  assert.equal(report.monthlyRecurring, '30000.00')
  assert.equal(report.collectedThisMonth, '30000.00')
  assert.equal(report.byMonth.length, 6)
  assert.equal((await api('GET', '/admin/payments', 'sa')).body.items[0].tenant, 'Empresa Uno')

  const mine = await api('GET', '/subscriptions', 'admin')
  assert.equal(mine.body.current.plan, 'growth')
  assert.equal(mine.body.payments.length, 1)
  assert.equal((await api('GET', '/subscriptions', 'other')).body.payments.length, 0)
  assert.equal((await api('GET', '/subscriptions', 'agent')).status, 403)

  const cancelled = await api('PATCH', `/admin/subscriptions/${id}`, 'sa', { status: 'cancelled' })
  assert.ok(cancelled.body.subscription.cancelledAt)
  assert.equal((await pay({ amount: 1, method: 'transfer', renew: true })).status, 409)
  assert.equal((await api('POST', '/admin/subscriptions', 'sa', input)).status, 201)
  assert.equal((await api('PATCH', `/admin/subscriptions/${id}`, 'sa', { status: 'active' })).status, 409)
  assert.equal(addCycle('2026-01-31', 'monthly'), '2026-02-28')
  assert.equal(addCycle('2028-02-29', 'yearly'), '2029-02-28')
  await m.Subscription.update({ currentPeriodStart: '2020-01-01', currentPeriodEnd: '2099-01-01' }, { where: { tenantId: ids.company, status: 'active' } })
  await m.Subscription.create({ tenantId: ids.other, plan: 'starter', status: 'active', price: '100', currentPeriodStart: '2020-01-01', currentPeriodEnd: '2099-01-01' })
})

test('notas de BVA: solo el super administrador', async () => {
  for (const who of ['owner', 'viewer'] as const) assert.equal((await api('GET', '/platform/notes', who)).status, 403)
  assert.equal((await api('GET', '/platform/notes')).status, 401)
  assert.equal((await api('POST', '/platform/notes', 'sa', { tenantId: 999, body: 'x' })).status, 404)
  const note = await api('POST', '/platform/notes', 'sa', { tenantId: ids.company, body: 'Llamar el lunes' })
  assert.equal(note.status, 201)
  assert.equal(note.body.note.author, 'Root')
  const edited = await api('PATCH', `/platform/notes/${note.body.note.id}`, 'sa', { body: 'Llamada hecha' })
  assert.equal(edited.body.note.body, 'Llamada hecha')
  assert.equal((await api('GET', `/platform/notes?tenantId=${ids.other}`, 'sa')).body.total, 0)
})

test('marca: dueño y administrador cambian solo la de su empresa, con color y logo https', async () => {
  assert.equal((await api('PATCH', '/tenant/branding', 'agent', { primaryColor: '#000000' })).status, 403)
  assert.equal((await api('PATCH', '/tenant/branding', 'owner', { primaryColor: 'rojo' })).status, 400)
  assert.equal((await api('PATCH', '/tenant/branding', 'owner', { logoUrl: 'http://x.cr/l.png' })).status, 400)
  assert.equal((await api('PATCH', '/tenant/branding', 'owner', { logoUrl: 'javascript:alert(1)' })).status, 400)
  assert.equal((await api('PATCH', '/tenant/branding', 'owner', { name: 'Otro' })).status, 400)
  const reply = await api('PATCH', '/tenant/branding', 'admin', { primaryColor: '#112233', logoUrl: 'https://x.cr/l.png', tenantId: ids.other })
  assert.equal(reply.status, 200)
  assert.equal((await m.Tenant.findByPk(ids.company))!.primaryColor, '#112233')
  assert.equal((await m.Tenant.findByPk(ids.other))!.primaryColor, '#2F5BFF')
})

test('consentimientos: gobernanza de la empresa y cifras agregadas para BVA', async () => {
  await m.Consent.create({ subjectKind: 'client_request', subjectId: 1, tenantId: ids.company, document: 'privacy', version: '1', accepted: true })
  assert.equal((await api('GET', '/consents', 'viewer')).body.total, 1)
  assert.equal((await api('GET', '/consents', 'other')).body.total, 0)
  assert.equal((await api('GET', '/consents', 'agent')).status, 403)
  const summary = await api('GET', '/admin/consents/summary', 'sa')
  assert.deepEqual(summary.body.items, [{ document: 'privacy', accepted: true, total: 1 }])
})

test('redes: flujo de borrador, aprobación y programación con permisos por rol', async () => {
  const input = { network: 'facebook', title: 'Promo', body: 'Texto', status: 'approved', tenantId: ids.other }
  assert.equal((await api('GET', '/social-posts', 'viewer')).status, 403)
  const mine = await api('POST', '/social-posts', 'agent', input)
  assert.equal(mine.status, 201)
  assert.equal(mine.body.post.status, 'draft')
  const path = `/social-posts/${mine.body.post.id}`
  for (const who of ['agent2', 'other'] as const) assert.equal((await api('PATCH', path, who, { title: 'X' })).status, 404)
  assert.equal((await api('GET', '/social-posts', 'agent2')).body.total, 0)
  assert.equal((await api('POST', `${path}/approve`, 'agent', {})).status, 403)
  assert.equal((await api('POST', `${path}/submit`, 'agent', {})).body.post.status, 'in_review')
  assert.equal((await api('PATCH', path, 'agent', { title: 'X' })).status, 409)
  assert.equal((await api('POST', `${path}/approve`, 'owner', { scheduledFor: '2020-01-01T00:00:00Z' })).status, 400)
  const approved = await api('POST', `${path}/approve`, 'owner', { scheduledFor: '2099-01-01T15:00:00Z' })
  assert.equal(approved.body.post.status, 'approved')
  assert.equal((await api('GET', '/social-posts?from=2099-01-01&to=2099-01-02', 'admin')).body.total, 1)
  const edited = await api('PATCH', path, 'admin', { body: 'Otro texto' })
  assert.deepEqual([edited.body.post.status, edited.body.post.scheduledFor], ['draft', null])
  assert.equal((await api('POST', `${path}/approve`, 'admin', { decision: 'reject', note: 'Falta imagen' })).body.post.status, 'rejected')
  assert.equal((await api('POST', `${path}/approve`, 'admin', {})).status, 409)
  assert.equal((await api('DELETE', path, 'agent', {})).status, 403)
  assert.equal((await api('DELETE', path, 'owner', {})).status, 204)
  await m.TenantModule.update({ enabled: false }, { where: { tenantId: ids.company, moduleKey: 'campaigns' } })
  assert.equal((await api('GET', '/social-posts', 'owner')).status, 403)
})

test('archivos: tipo por contenido, tope, nombre generado y descarga solo de la propia empresa', async () => {
  const pdf = Buffer.from('%PDF-1.4\ncontenido')
  const upload = (who: Who, name: string, data: Buffer) => api('POST', '/files', who, { name, contentBase64: data.toString('base64') })
  assert.equal((await upload('viewer', 'a.pdf', pdf)).status, 403)
  assert.equal((await api('POST', '/files', undefined, { name: 'a.pdf', contentBase64: 'x' })).status, 401)
  assert.equal((await upload('owner', 'virus.pdf', Buffer.from('MZ ejecutable'))).status, 415)
  assert.equal((await api('POST', '/files', 'owner', { name: 'a.pdf', contentBase64: '***' })).status, 400)
  assert.equal((await upload('owner', 'grande.pdf', Buffer.concat([pdf, Buffer.alloc(2 * 1024 * 1024)]))).status, 413)
  assert.equal((await upload('owner', 'enorme.pdf', Buffer.alloc(4 * 1024 * 1024))).status, 413)

  const saved = await upload('agent', '../../..\\factura.exe', pdf)
  assert.equal(saved.status, 201, JSON.stringify(saved.body))
  assert.equal(saved.body.file.mimeType, 'application/pdf')
  assert.match(saved.body.file.name, /^[^/\\]+\.pdf$/)
  const stored = readdirSync(join(folder, ids.company))
  assert.equal(stored.length, 1)
  assert.match(stored[0]!, /^[0-9a-f-]{36}\.pdf$/)

  const path = `/files/${saved.body.file.id}`
  assert.equal((await api('GET', `${path}/download`, 'other')).status, 404)
  assert.equal((await api('GET', `${path}/download`, 'viewer')).status, 403)
  const download = await api('GET', `${path}/download`, 'owner')
  assert.equal(download.status, 200)
  assert.deepEqual(download.raw, pdf)
  assert.match(download.headers.get('content-disposition')!, /^attachment/)
  assert.equal(download.headers.get('x-content-type-options'), 'nosniff')
  assert.equal((await api('GET', '/files', 'viewer')).body.total, 1)
  assert.equal((await api('GET', '/files', 'other')).body.total, 0)
  assert.equal((await api('DELETE', path, 'agent', {})).status, 403)
  assert.equal((await api('DELETE', path, 'other', {})).status, 404)
  assert.equal((await api('DELETE', path, 'admin', {})).status, 204)
  assert.equal(readdirSync(join(folder, ids.company)).length, 0)
  assert.equal(safeName('...', { mime: 'image/png', extensions: ['png'] }), 'archivo.png')
  // El resto de la API conserva su tope de 100 kB.
  assert.equal((await api('PATCH', '/tenant/branding', 'owner', { logoUrl: 'a'.repeat(200_000) })).status, 413)
})

test('agente 16: lo ejecuta el super administrador sobre la empresa de plataforma', async () => {
  const path = '/platform/agents/clients/run'
  assert.equal((await api('POST', path, 'owner', {})).status, 403)
  assert.equal((await api('POST', path, 'sa', {})).status, 503)
  setLlmClientForTests(llm)
  assert.equal((await api('POST', path, 'sa', { dias: 1 })).status, 400)
  const reply = await api('POST', path, 'sa', { dias: 30 })
  assert.equal(reply.status, 200, JSON.stringify(reply.body))
  assert.equal(reply.body.run.result, 'ok', JSON.stringify(reply.body))
  assert.equal(String((await m.AgentRun.findByPk(reply.body.run.id))!.tenantId), ids.bva)
  assert.ok(await m.AuditLog.findOne({ where: { action: 'platform.agent_clients.run' } }))
})

test('resumen: lo que espera atención y filtro de suscripciones en gracia o vencidas', async () => {
  const { daysBefore } = await import('../src/middlewares/requireActiveSubscription.js')
  const { todayIn } = await import('../src/utils/tenantData.js')
  const today = todayIn('America/Costa_Rica')
  const attention = async () => (await api('GET', '/admin/dashboard', 'sa')).body.attention
  const due = async (value: string) => (await api('GET', `/admin/subscriptions?due=${value}`, 'sa')).body.items.map((s: { id: unknown }) => String(s.id))
  const before = await attention()
  const row = (end: string, status: 'active' | 'cancelled') =>
    m.Subscription.create({ tenantId: ids.other, plan: 'starter', status, price: '100', currentPeriodStart: '2020-01-01', currentPeriodEnd: end })
  const rows = await Promise.all([row(daysBefore(today, 1), 'active'), row(daysBefore(today, 6), 'active'), row(daysBefore(today, 1), 'cancelled')])
  const [grace, expired, cancelled] = rows.map((r) => String(r.id))

  const after = await attention()
  assert.equal(after.graceSubscriptions, before.graceSubscriptions + 1)
  assert.equal(after.expiredSubscriptions, before.expiredSubscriptions + 1)
  for (const key of ['pendingPayments', 'pendingDeletions', 'agentOrdersInReview']) assert.equal(typeof after[key], 'number')
  assert.ok((await due('grace')).includes(grace) && !(await due('grace')).includes(expired))
  assert.ok((await due('expired')).includes(expired) && !(await due('expired')).includes(cancelled))
  assert.equal((await api('GET', '/admin/subscriptions?due=otra', 'sa')).status, 400)
  await Promise.all(rows.map((r) => r.destroy()))
})

test('empresas: la lista y la ficha traen suscripción, vencimiento y pagos por confirmar', async () => {
  const find = async () => (await api('GET', `/admin/tenants/${ids.other}`, 'sa')).body.tenant
  await m.Subscription.update({ status: 'cancelled' }, { where: { tenantId: ids.other } })
  assert.equal((await find()).subscription, null)
  const row = await m.Subscription.create({ tenantId: ids.other, plan: 'growth', status: 'active', price: '100', currentPeriodStart: '2020-01-01', currentPeriodEnd: '2021-01-01' })
  const tenant = await find()
  assert.equal(tenant.subscription.plan, 'growth')
  assert.equal(tenant.subscription.due, 'expired')
  assert.equal(typeof tenant.pendingPayments, 'number')
  const listed = (await api('GET', '/admin/tenants', 'sa')).body.items.find((t: { id: unknown }) => String(t.id) === ids.other)
  assert.equal(listed.subscription.due, 'expired')
  await row.destroy()
})
