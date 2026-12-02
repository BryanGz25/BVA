import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { Sequelize } from 'sequelize'
process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS = '4'
const { initModels } = await import('../src/models/index.js')
const { runAdmin } = await import('../src/scripts/adminCommand.js')
const db = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(db)
before(() => db.sync({ force: true }))
after(() => db.close())

test('admin: crear, validar clave y correo repetido, auditar sin secretos', async () => {
  await assert.rejects(runAdmin(['create', 'weak@bva.cr', 'Persona'], 'corta'))
  assert.equal(await m.SuperAdmin.count(), 0)
  await runAdmin(['create', 'ROOT@bva.cr', 'Persona'], 'ClaveSegura2026!')
  const admin = await m.SuperAdmin.findOne({ where: { email: 'root@bva.cr' } })
  assert.ok(admin)
  await assert.rejects(runAdmin(['create', 'root@bva.cr', 'Otra'], 'ClaveSegura2026!'))
  assert.equal(await m.SuperAdmin.count(), 1)
  const audit = await m.AuditLog.findOne({ where: { action: 'admin.create' } })
  assert.equal(audit?.actorKind, 'system')
  assert.deepEqual(audit?.metadata, { email: 'root@bva.cr' })
})

test('admin: desbloquear IP y cuenta, conservar otros bloqueos', async () => {
  const admin = (await m.SuperAdmin.findOne())!
  await m.SecurityBlock.blockIp('203.0.113.5', 'Prueba')
  await m.SecurityBlock.blockIp('203.0.113.6', 'Prueba')
  await m.SecurityBlock.blockUser('super_admin', admin.id, 'root', 'Prueba')
  await runAdmin(['unblock-ip', '203.0.113.5'])
  assert.equal(await m.SecurityBlock.isIpBlocked('203.0.113.5'), false)
  assert.equal(await m.SecurityBlock.isIpBlocked('203.0.113.6'), true)
  await runAdmin(['unblock-admin', 'ROOT@bva.cr'])
  assert.equal(await m.SecurityBlock.isUserBlocked('super_admin', admin.id), false)
  await assert.rejects(runAdmin(['unblock-admin', 'missing@bva.cr']))
  assert.equal(await m.AuditLog.count({ where: { action: 'security.unblock.user' } }), 1)
})

test('admin: plataforma idempotente y argumentos invalidos', async () => {
  await runAdmin(['platform', 'BVA'])
  await runAdmin(['platform'])
  assert.equal(await m.Tenant.count({ where: { isPlatform: true } }), 1)
  assert.equal(await m.Tenant.count(), 1)
  await assert.rejects(runAdmin(['desconocido']))
  await assert.rejects(runAdmin(['create', 'root@bva.cr']))
})
