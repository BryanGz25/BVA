import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import { Sequelize } from 'sequelize'


process.env.N8N_WEBHOOK_SECRET = 'secreto-de-prueba-de-facturas'
process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
const { signAutomationPayload } = await import('../src/utils/automation.js')

const { initModels } = await import('../src/models/index.js')
const { createApp } = await import('../src/app.js')

const secret = 'secreto-de-prueba-de-facturas'
const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const models = initModels(sequelize)
const app = createApp({ waha: null })
const server = app.listen(0)
let url = ''
before(async () => {
  await sequelize.sync({ force: true })
  if (!server.listening) await new Promise(resolve => server.once('listening', resolve))
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/webhooks/n8n/facturas`
})
after(async () => { await new Promise<void>(resolve => server.close(() => resolve())); await sequelize.close() })
const data = { format: 'xml', issuer: 'Empresa de prueba', taxId: '3101000000', number: '00100001010000000001', date: '2026-12-02T08:00:00-06:00', total: '1250.50', currency: 'CRC' }
const payload = (value: unknown = data) => JSON.stringify({ id: 'factura-prueba', event: 'invoice.received', at: new Date().toISOString(), data: value })
async function send(body: string, signature?: string, timestamp = String(Math.floor(Date.now() / 1000))) {
  return fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', 'X-BVA-Timestamp': timestamp,
    'X-BVA-Signature': signature ?? signAutomationPayload(secret, timestamp, body) }, body })
}
test('firma válida registra la factura en la bitácora', async () => {
  assert.equal((await send(payload())).status, 202)
  const entry = await models.AuditLog.findOne({ where: { action: 'invoice.received' } })
  assert.equal(entry?.actorKind, 'system')
  assert.equal(entry?.tenantId, null)
  assert.deepEqual(entry?.metadata, { eventId: 'factura-prueba', at: entry?.metadata?.at, ...data })
})
test('rechaza firma inválida y vencida', async () => {
  const count = await models.AuditLog.count()
  assert.equal((await send(payload(), `sha256=${'0'.repeat(64)}`)).status, 401)
  assert.equal((await send(payload(), undefined, String(Math.floor(Date.now() / 1000) - 600))).status, 401)
  assert.equal(await models.AuditLog.count(), count)
})
test('rechaza JSON y datos mal formados con firma válida', async () => {
  const count = await models.AuditLog.count()
  for (const body of ['{', 'null', '[]', payload({ ...data, total: '-1' }), payload({ ...data, issuer: null }), payload({ ...data, currency: 'crc' }), payload({ ...data, date: 'ayer' }), payload({ ...data, format: 'otro' })]) {
    assert.equal((await send(body)).status, 400)
  }
  assert.equal(await models.AuditLog.count(), count)
})
test('acepta PDF como texto con campos pendientes', async () => {
  assert.equal((await send(payload({ format: 'pdf', issuer: null, taxId: null, number: null, date: null, total: null, currency: null, text: 'Factura de prueba' }))).status, 202)
})
