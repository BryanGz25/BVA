import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Sequelize } from 'sequelize'

process.env.NODE_ENV = 'test'
process.env.JWT_SECRET ??= 'secreto-de-pruebas-con-mas-de-treinta-y-dos-caracteres'

const { initModels, SecurityBlock, Tenant } = await import('../src/models/index.js')
const { MIGRATIONS, migrate, pendingMigrations } = await import('../src/migrations/index.js')

test('migraciones: alteran una base con el esquema anterior, rellenan datos y no se repiten', async () => {
  const db = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
  initModels(db)
  await db.sync()
  const q = db.getQueryInterface()

  // Se devuelve la base al esquema anterior: sin las columnas ni los índices nuevos.
  await q.removeIndex('security_blocks', 'uq_security_blocks_active_key')
  await q.removeColumn('security_blocks', 'active_key')
  await q.removeColumn('tenants', 'is_platform')
  await q.removeColumn('tenants', 'is_test')
  await q.removeIndex('waha_messages', 'ix_waha_tenant_created')
  await q.removeColumn('customers', 'created_by')
  for (const table of ['appointments', 'bookings', 'orders']) await q.removeColumn(table, 'assigned_to')
  await q.dropTable('dispatch_stops')
  await q.removeColumn('dispatches', 'assigned_to')
  const old = { kind: 'ip', ip: '203.0.113.5', reason: 'r', created_at: new Date() }
  await q.bulkInsert('security_blocks', [{ ...old, label: 'a' }, { ...old, label: 'b' }])

  assert.equal((await pendingMigrations(db)).length, MIGRATIONS.length)
  assert.equal((await migrate(db)).length, MIGRATIONS.length)
  assert.ok('is_platform' in (await q.describeTable(Tenant.tableName)))
  // Valor de agentes: columna nullable (sin valor por defecto) e índice nuevos.
  assert.equal((await q.describeTable(Tenant.tableName)).is_test!.allowNull, true)
  assert.ok(((await q.showIndex('waha_messages')) as Array<{ name: string }>).some((i) => i.name === 'ix_waha_tenant_created'))
  assert.equal((await q.describeTable('customers')).created_by!.allowNull, true)
  for (const table of ['appointments', 'bookings', 'orders']) {
    assert.equal((await q.describeTable(table)).assigned_to!.allowNull, true)
  }
  assert.equal((await q.describeTable('dispatches')).assigned_to!.allowNull, true)
  assert.ok((await q.describeTable('dispatch_stops')).position)
  const keys = (await SecurityBlock.findAll({ order: [['id', 'ASC']] })).map((b) => b.activeKey)
  assert.deepEqual(keys, ['ip:203.0.113.5', null])
  assert.deepEqual(await migrate(db), [])
  await db.close()
})
