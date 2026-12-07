import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import { Sequelize } from 'sequelize'


process.env.N8N_WEBHOOK_SECRET = 'secreto-de-prueba-de-facturas'
process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
const { signAutomationPayload } = await import('../src/utils/automation.js')

const { initModels } = await import('../src/models/index.js')
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')
const { signSessionToken } = await import('../src/utils/jwt.js')

const secret = 'secreto-de-prueba-de-facturas'
const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const models = initModels(sequelize)
const app = createApp({ waha: null })
const server = app.listen(0)
let url = ''
let base = ''
let adminCookie = ''
let ownerCookie = ''
before(async () => {
  await sequelize.sync({ force: true })
  if (!server.listening) await new Promise(resolve => server.once('listening', resolve))
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`
  url = `${base}/webhooks/n8n/facturas`
  const cookieFor = async (kind: 'user' | 'super_admin', id: unknown, tenantId: string | null, role: string) => {
    const session = await models.Session.start({ kind, subjectId: String(id), tenantId, ip: '127.0.0.1', userAgent: 'test' })
    return `${config.session.cookieName}=${signSessionToken({ subjectId: String(id), sessionId: session.id, kind, tenantId, role }, session.expiresAt, config.jwt)}`
  }
  const sa = await models.SuperAdmin.createAdmin({ email: 'root@bva.cr', password: 'ClaveMuyLarga2026!', fullName: 'Root' }, { rounds: 4 })
  adminCookie = await cookieFor('super_admin', sa.id, null, 'super_admin')
  const tenant = await models.Tenant.create({ slug: 'empresa-facturas', name: 'Empresa', status: 'active' })
  const owner = await models.User.createUser({ tenantId: tenant.id, email: 'duena@empresa.cr', password: 'ClaveSegura2026', fullName: 'Dueña', role: 'owner' }, { rounds: 4 })
  ownerCookie = await cookieFor('user', owner.id, String(tenant.id), 'owner')
})
after(async () => { await new Promise<void>(resolve => server.close(() => resolve())); await sequelize.close() })
const data = { format: 'xml', issuer: 'Empresa de prueba', taxId: '3101000000', number: '00100001010000000001', date: '2026-12-02T08:00:00-06:00', total: '1250.50', currency: 'CRC' }
const payload = (value: unknown = data, id = 'factura-prueba') => JSON.stringify({ id, event: 'invoice.received', at: new Date().toISOString(), data: value })
async function send(body: string, signature?: string, timestamp = String(Math.floor(Date.now() / 1000))) {
  return fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', 'X-BVA-Timestamp': timestamp,
    'X-BVA-Signature': signature ?? signAutomationPayload(secret, timestamp, body) }, body })
}
async function admin(method: string, path: string, cookie = adminCookie, body?: unknown) {
  const response = await fetch(`${base}${path}`, {
    method, headers: { 'content-type': 'application/json', cookie, origin: config.corsOrigins[0] },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return { status: response.status, body: await response.json() as Record<string, any> }
}

test('firma válida guarda la factura y la bitácora registra el evento sin su contenido', async () => {
  const response = await send(payload())
  assert.equal(response.status, 202)
  assert.deepEqual(await response.json(), { ok: true, duplicate: false })
  const invoice = await models.ReceivedInvoice.findOne({ where: { eventId: 'factura-prueba' } })
  assert.equal(invoice?.status, 'pending')
  assert.equal(invoice?.issuer, data.issuer)
  assert.equal(invoice?.taxId, data.taxId)
  assert.equal(invoice?.number, data.number)
  assert.equal(invoice?.issuedAt, data.date)
  assert.equal(Number(invoice?.total), 1250.5)
  assert.equal(invoice?.text, null)
  const entry = await models.AuditLog.findOne({ where: { action: 'invoice.received' } })
  assert.equal(entry?.actorKind, 'system')
  assert.equal(entry?.tenantId, null)
  assert.equal(String(entry?.entityId), String(invoice?.id))
  assert.deepEqual(entry?.metadata, { eventId: 'factura-prueba', format: 'xml' })
})
test('un aviso repetido no crea otra factura ni otra entrada en la bitácora', async () => {
  const before = { invoices: await models.ReceivedInvoice.count(), logs: await models.AuditLog.count() }
  const response = await send(payload())
  assert.equal(response.status, 202)
  assert.deepEqual(await response.json(), { ok: true, duplicate: true })
  assert.equal(await models.ReceivedInvoice.count(), before.invoices)
  assert.equal(await models.AuditLog.count(), before.logs)
})
test('rechaza firma inválida y vencida', async () => {
  const count = await models.AuditLog.count()
  assert.equal((await send(payload(), `sha256=${'0'.repeat(64)}`)).status, 401)
  assert.equal((await send(payload(), undefined, String(Math.floor(Date.now() / 1000) - 600))).status, 401)
  assert.equal(await models.AuditLog.count(), count)
})
test('rechaza JSON y datos mal formados con firma válida', async () => {
  const count = await models.AuditLog.count()
  const invoices = await models.ReceivedInvoice.count()
  for (const body of ['{', 'null', '[]', payload({ ...data, total: '-1' }), payload({ ...data, issuer: null }), payload({ ...data, currency: 'crc' }), payload({ ...data, date: 'ayer' }), payload({ ...data, format: 'otro' })]) {
    assert.equal((await send(body)).status, 400)
  }
  assert.equal(await models.AuditLog.count(), count)
  assert.equal(await models.ReceivedInvoice.count(), invoices)
})
test('acepta PDF como texto con campos pendientes y conserva el texto completo', async () => {
  const text = `Factura de prueba ${'x'.repeat(1200)}`
  assert.equal((await send(payload({ format: 'pdf', issuer: null, taxId: null, number: null, date: null, total: null, currency: null, text }, 'factura-pdf'))).status, 202)
  const invoice = await models.ReceivedInvoice.findOne({ where: { eventId: 'factura-pdf' } })
  assert.equal(invoice?.format, 'pdf')
  assert.equal(invoice?.issuer, null)
  assert.equal(invoice?.text, text)
})
test('el super administrador lista, abre y marca como revisadas las facturas', async () => {
  const list = await admin('GET', '/platform/invoices?status=pending')
  assert.equal(list.status, 200)
  const pdf = list.body.items.find((item: { format: string }) => item.format === 'pdf')
  assert.equal(pdf.hasText, true)
  assert.equal('text' in pdf, false)
  const detail = await admin('GET', `/platform/invoices/${pdf.id}`)
  assert.match(detail.body.invoice.text, /^Factura de prueba/)

  const reviewed = await admin('PATCH', `/platform/invoices/${pdf.id}`, adminCookie, { status: 'reviewed' })
  assert.equal(reviewed.status, 200)
  assert.equal(reviewed.body.invoice.status, 'reviewed')
  assert.equal(reviewed.body.invoice.reviewer, 'Root')
  assert.ok(reviewed.body.invoice.reviewedAt)
  const pending = await admin('GET', '/platform/invoices?status=pending')
  assert.ok(!pending.body.items.some((item: { id: string }) => item.id === pdf.id))
  assert.equal((await admin('PATCH', `/platform/invoices/${pdf.id}`, adminCookie, { status: 'pagada' })).status, 400)
  assert.equal((await admin('GET', '/platform/invoices?status=otra')).status, 400)
  assert.ok(await models.AuditLog.findOne({ where: { action: 'platform.invoice.review' } }))
})
test('una empresa no puede ver ni revisar las facturas del buzón de BVA', async () => {
  assert.equal((await admin('GET', '/platform/invoices', ownerCookie)).status, 403)
  assert.equal((await admin('PATCH', '/platform/invoices/1', ownerCookie, { status: 'reviewed' })).status, 403)
})
