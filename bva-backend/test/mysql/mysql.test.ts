/**
 * Pruebas contra MySQL real. Cubren lo que SQLite no reproduce: filas contadas al actualizar,
 * aislamiento entre transacciones, bloqueos de fila y migraciones sobre MySQL 8.
 *
 * Se corren con `npm run test:mysql` y una base de pruebas VACÍA y propia (se borra entera):
 *   MYSQL_TEST_DB=bva_test  (usa DB_HOST, DB_PORT, DB_USER y DB_PASSWORD del .env)
 * Sin MYSQL_TEST_DB se saltan, para que `npm test` siga corriendo solo en SQLite.
 */
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { Sequelize } from 'sequelize'

const DB = process.env.MYSQL_TEST_DB?.trim()
const skip = !DB ? 'defina MYSQL_TEST_DB para correr las pruebas contra MySQL' : false
// Nunca contra la base de trabajo: el nombre debe decir que es de pruebas.
if (DB && !/test/i.test(DB)) throw new Error('MYSQL_TEST_DB debe ser una base de pruebas (su nombre debe incluir "test")')

process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS ??= '4'
process.env.AGENTS_LLM_API_KEY = ''

const { initModels } = await import('../../src/models/index.js')
const { createApp } = await import('../../src/app.js')
const { config } = await import('../../src/config/env.js')
const { migrate, pendingMigrations } = await import('../../src/migrations/index.js')
const { syncAgentCatalog } = await import('../../src/services/agentService.js')
const { ensureAgentProducts } = await import('../../src/services/agentCatalog.js')
const { reserveRun } = await import('../../src/services/agentQuota.js')
const { processGatewayEvent } = await import('../../src/services/agentBilling.js')
const { createOrder } = await import('../../src/services/agentCommerce.js')
const { setPaymentGatewayForTests, simulatedGateway } = await import('../../src/services/paymentGateway.js')
const { AGENT_TERMS_VERSION } = await import('../../src/config/agentCatalog.js')

const sequelize = new Sequelize(DB ?? 'sin_base', config.db.user, config.db.password, {
  host: config.db.host,
  port: config.db.port,
  dialect: 'mysql',
  timezone: '+00:00',
  logging: false,
  pool: { max: 15, min: 0, idle: 10_000, acquire: 30_000 },
  define: { charset: 'utf8mb4', collate: 'utf8mb4_0900_ai_ci', underscored: true },
  dialectOptions: { supportBigNumbers: true, bigNumberStrings: true },
})
const m = initModels(sequelize)

let server: Server
let baseUrl = ''
const ADMIN = { email: 'admin@mysql-test.cr', password: 'ClaveAdmin2026!' }

async function api(method: string, path: string, { cookie, body }: { cookie?: string; body?: unknown } = {}) {
  const res = await fetch(`${baseUrl}/api${path}`, {
    method,
    headers: { 'content-type': 'application/json', origin: config.corsOrigins[0], ...(cookie ? { cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await res.text()
  return { status: res.status, body: text ? JSON.parse(text) : null, setCookie: res.headers.get('set-cookie') }
}

let n = 0
async function tenantWithOwner() {
  n++
  const tenant = await m.Tenant.create({ slug: `mysql-${n}`, name: `MySQL ${n}`, status: 'active' })
  const owner = await m.User.createUser({ tenantId: tenant.id, email: `duena${n}@mysql.cr`, password: 'ClaveSegura2026', fullName: 'Dueña', role: 'owner' }, { rounds: 4 })
  return { tenant, owner }
}

before(async () => {
  if (skip) return
  // Esquema desde cero, como en una instalación nueva: modelos y luego migraciones.
  await sequelize.drop()
  await sequelize.sync()
  await migrate(sequelize)
  await syncAgentCatalog()
  await ensureAgentProducts()
  await m.SuperAdmin.createAdmin({ ...ADMIN, fullName: 'Admin MySQL' }, { rounds: 4 })
  setPaymentGatewayForTests(simulatedGateway)
  server = createApp().listen(0)
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

after(async () => {
  setPaymentGatewayForTests(undefined)
  server?.close()
  await sequelize.close()
})

test('MySQL: las migraciones se aplican sobre el esquema y repetirlas no hace nada', { skip }, async () => {
  assert.deepEqual(await pendingMigrations(sequelize), [])
  assert.deepEqual(await migrate(sequelize), [])
  const columns = await sequelize.getQueryInterface().describeTable('agent_licenses')
  for (const name of ['source', 'subscription_id', 'suspended_at']) assert.ok(columns[name], `falta agent_licenses.${name}`)
})

test('MySQL: dos peticiones en el mismo segundo no cierran la sesión', { skip }, async () => {
  const { tenant, owner } = await tenantWithOwner()
  const session = await m.Session.start({ kind: 'user', subjectId: String(owner.id), tenantId: String(tenant.id), ip: '127.0.0.1', userAgent: 'test' })
  const now = new Date()
  // En MySQL, actualizar con los mismos valores cuenta 0 filas cambiadas: no debe leerse como vencida.
  assert.ok(await m.Session.touch(session.id, now))
  assert.ok(await m.Session.touch(session.id, now))
})

test('MySQL: al guardar los módulos, la respuesta trae los que quedaron activos', { skip }, async () => {
  const { tenant } = await tenantWithOwner()
  const login = await api('POST', '/admin/auth/login', { body: ADMIN })
  assert.equal(login.status, 200)
  const cookie = login.setCookie!.split(';')[0]
  const res = await api('PUT', `/admin/tenants/${tenant.id}/modules`, { cookie, body: { modules: { crm: true, campaigns: true } } })
  assert.equal(res.status, 200)
  assert.deepEqual(res.body.modules, ['campaigns', 'crm'])
})

test('MySQL: el cupo no se pasa con ejecuciones simultáneas (bloqueo de fila)', { skip }, async () => {
  const { tenant } = await tenantWithOwner()
  await m.AgentQuota.create({ tenantId: tenant.id, agentCode: 'facturas', includedRuns: 5, usedRuns: 0, extraRuns: 2, periodStart: new Date(), periodEnd: new Date(Date.now() + 86_400_000) })
  const results = await Promise.allSettled(Array.from({ length: 12 }, () => reserveRun(tenant.id, 'facturas', 'paid')))
  const ok = results.filter((r) => r.status === 'fulfilled').length
  assert.equal(ok, 7) // 5 del mes + 2 extra
  for (const r of results) if (r.status === 'rejected') assert.equal((r.reason as { code?: string }).code, 'quota_exhausted')
  const quota = await m.AgentQuota.findOne({ where: { tenantId: tenant.id, agentCode: 'facturas' } })
  assert.equal(quota!.usedRuns, 5)
  assert.equal(quota!.extraRuns, 0)
})

test('MySQL: el mismo aviso de pago dos veces a la vez activa y cobra una sola vez', { skip }, async () => {
  const { tenant, owner } = await tenantWithOwner()
  const order = await createOrder({
    tenantId: tenant.id, userId: owner.id, kind: 'agent', code: 'facturas', termsVersion: AGENT_TERMS_VERSION, returnUrl: 'http://localhost:5173/panel',
  })
  const event = { id: `evt-${order.id}`, type: 'checkout.paid' as const, mode: 'test' as const, orderRef: order.providerRef!, paymentRef: `pay-${order.id}`, occurredAt: new Date() }
  const results = await Promise.all([processGatewayEvent(event, 'simulated'), processGatewayEvent(event, 'simulated')])
  assert.deepEqual([...results].sort(), ['ignored', 'processed'])
  assert.equal(await m.AgentPayment.count({ where: { tenantId: tenant.id } }), 1)
  assert.equal(await m.AgentSubscription.count({ where: { tenantId: tenant.id } }), 1)
  assert.equal(await m.AgentLicense.count({ where: { tenantId: tenant.id, source: 'paid' } }), 1)
})

test('MySQL: dos compras simultáneas de lo mismo dejan una sola abierta', { skip }, async () => {
  const { tenant, owner } = await tenantWithOwner()
  const request = { tenantId: tenant.id, userId: owner.id, kind: 'agent' as const, code: 'redes', termsVersion: AGENT_TERMS_VERSION, returnUrl: 'http://localhost:5173/panel' }
  const results = await Promise.allSettled([createOrder(request), createOrder(request), createOrder(request)])
  const ids = new Set(results.filter((r) => r.status === 'fulfilled').map((r) => String((r as PromiseFulfilledResult<{ id: unknown }>).value.id)))
  for (const r of results) if (r.status === 'rejected') assert.equal((r.reason as { status?: number }).status, 409)
  assert.equal(await m.AgentOrder.count({ where: { tenantId: tenant.id, status: 'pending' } }), 1)
  assert.ok(ids.size <= 1)
})
