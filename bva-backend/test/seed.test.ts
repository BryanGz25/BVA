import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { Sequelize } from 'sequelize'

process.env.NODE_ENV = 'test'
process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS = '4'
process.env.BVA_PLATFORM_TENANT_SLUG = 'bva'

const { initModels } = await import('../src/models/index.js')
const { migrate } = await import('../src/migrations/index.js')
const { runSeed } = await import('../src/scripts/seedData.js')

const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(sequelize)
after(() => sequelize.close())

const counts = async () =>
  Object.fromEntries(await Promise.all(Object.entries(m).map(async ([name, model]) => [name, await (model as typeof m.Tenant).count()] as const)))

test('seed: crea la empresa de plataforma, licencias y datos de cada módulo, y repetirlo no duplica', async () => {
  await migrate(sequelize)
  const first = await runSeed('ClaveDePrueba2026')
  assert.ok(first.some((line) => line.includes('empresa de plataforma')))

  const platform = await m.Tenant.findOne({ where: { isPlatform: true } })
  assert.equal(platform?.slug, 'bva')
  const before = await counts()
  for (const name of [
    'AgentLicense', 'Customer', 'Lead', 'Service', 'Staff', 'Appointment', 'Property', 'Booking', 'Product', 'Order', 'OrderItem',
    'InventoryLog', 'Receivable', 'Vehicle', 'Driver', 'Dispatch', 'SocialPost', 'Subscription', 'SubscriptionPayment', 'PlatformNote',
  ]) {
    assert.ok((before[name] ?? 0) > 0, `sin datos de ejemplo: ${name}`)
  }
  assert.equal(await m.AgentLicense.count({ where: { tenantId: platform!.id } }), 1)

  assert.deepEqual(await runSeed('ClaveDePrueba2026'), [])
  assert.deepEqual(await counts(), before)
})

test('seed: exige una contraseña que cumpla la política', async () => {
  await assert.rejects(runSeed('corta'))
})
