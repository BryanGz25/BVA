import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import type { AddressInfo } from 'node:net'
import { Sequelize } from 'sequelize'
process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
const { initModels } = await import('../src/models/index.js')
const { requireActiveSubscription, daysBefore, SUBSCRIPTION_GRACE_DAYS } = await import('../src/middlewares/requireActiveSubscription.js')
const { todayIn } = await import('../src/utils/tenantData.js')
const db = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(db)
let tenantId: string
const app = express()
app.use((req, _res, next) => { req.user = { kind: 'user', tenantId, role: 'owner' } as typeof req.user; next() })
app.post('/', requireActiveSubscription, (_req, res) => { res.sendStatus(204) })
app.use((error: { status: number; code: string }, _req: express.Request, res: express.Response, _next: express.NextFunction) => { res.status(error.status).json({ code: error.code }) })
const server = app.listen(0)
const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
before(async () => {
  await db.sync({ force: true })
  tenantId = String((await m.Tenant.create({ slug: 'sub-test', name: 'Prueba', status: 'active' })).id)
})
after(async () => { await new Promise<void>((resolve) => server.close(() => resolve())); await db.close() })
test('suscripcion: ausente, estados, vencimiento, inicio futuro y aislamiento', async () => {
  const call = () => fetch(url, { method: 'POST' })
  const missing = await call()
  assert.equal(missing.status, 402)
  assert.equal(((await missing.json()) as { code: string }).code, 'subscription_inactive')
  const row = await m.Subscription.create({ tenantId, plan: 'starter', status: 'active', price: '100', currentPeriodStart: '2020-01-01', currentPeriodEnd: '2099-01-01' })
  for (const status of ['active', 'trialing', 'past_due', 'cancelled'] as const) {
    await row.update({ status })
    // Pago pendiente es justamente la gracia: sigue trabajando. Cancelada, no.
    assert.equal((await call()).status, ['active', 'trialing', 'past_due'].includes(status) ? 204 : 402)
  }
  await row.update({ status: 'active', currentPeriodEnd: '2021-01-01' })
  assert.equal((await call()).status, 402)
  const today = todayIn('America/Costa_Rica')
  await row.update({ currentPeriodEnd: today })
  assert.equal((await call()).status, 204)
  // Gracia: hasta SUBSCRIPTION_GRACE_DAYS días después del fin del periodo; un día más, no.
  await row.update({ currentPeriodEnd: daysBefore(today, SUBSCRIPTION_GRACE_DAYS) })
  assert.equal((await call()).status, 204)
  await row.update({ currentPeriodEnd: daysBefore(today, SUBSCRIPTION_GRACE_DAYS + 1) })
  assert.equal((await call()).status, 402)
  await row.update({ currentPeriodStart: '2098-01-01', currentPeriodEnd: '2099-01-01' })
  assert.equal((await call()).status, 402)
  await row.update({ currentPeriodStart: '2020-01-01' })
  tenantId = String((await m.Tenant.create({ slug: 'other-sub', name: 'Otra', status: 'active' })).id)
  assert.equal((await call()).status, 402)
})

test('daysBefore resta días a una fecha sin depender de la zona horaria', () => {
  assert.equal(daysBefore('2026-03-03', 5), '2026-02-26')
  assert.equal(daysBefore('2026-01-02', 5), '2025-12-28')
  assert.equal(SUBSCRIPTION_GRACE_DAYS, 5)
})
