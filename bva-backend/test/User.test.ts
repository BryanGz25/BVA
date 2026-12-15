import { test, before } from 'node:test'
import assert from 'node:assert/strict'
import bcrypt from 'bcrypt'
import { Sequelize } from 'sequelize'

process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS ??= '4'
const { initModels, ValidationError } = await import('../src/models/index.js')
const { matchesPassword, rehashIfWeak } = await import('../src/utils/password.js')

const ROUNDS = 4 // bajo solo para que las pruebas sean rápidas; en producción 12

// Base de datos en memoria: el ORM corre de verdad, sin necesitar MySQL.
const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(sequelize)
const { Tenant, User } = m

let clinic: InstanceType<typeof Tenant>
let hotel: InstanceType<typeof Tenant>

before(async () => {
  await sequelize.sync({ force: true })
  clinic = await Tenant.create({ slug: 'clinica-vida', name: 'Clínica Vida', primaryColor: '#14B8A6' })
  hotel = await Tenant.create({ slug: 'cabinas-arenal', name: 'Cabinas Arenal' })
})

const makeUser = (tenantId: number | string, email: string, password = 'ClaveSegura2026', extra = {}) =>
  User.createUser({ tenantId, email, password, fullName: 'Ana Rojas', ...extra }, { rounds: ROUNDS })

test('crea todas las tablas del esquema a partir de los modelos', async () => {
  const tables = (await sequelize.getQueryInterface().showAllTables()).map(String).sort()
  assert.deepEqual(tables, [
    'agenda_settings', 'agent_follow_ups', 'agent_licenses', 'agent_orders', 'agent_payments', 'agent_products', 'agent_quotas', 'agent_run_actions', 'agent_runs', 'agent_schedules', 'agent_subscriptions', 'agent_tokens',
    'agent_trials', 'agents', 'ai_agents', 'appointments', 'audit_logs', 'bookings', 'business_closures', 'business_hours', 'campaigns',
    'client_requests', 'consents', 'customers', 'deletion_requests', 'dispatch_stops', 'dispatches', 'drivers', 'email_broadcasts', 'inventory_logs', 'leads', 'legal_documents',
    'login_attempts', 'login_challenges', 'mfa_recovery_codes', 'oauth_flows', 'order_items', 'orders', 'page_visits', 'password_reset_tokens', 'payment_customers', 'payment_events', 'platform_notes', 'platform_settings', 'products', 'properties', 'receivables', 'received_invoices',
    'request_assignments', 'request_messages', 'request_notes', 'security_blocks', 'services', 'sessions', 'social_posts', 'staff', 'stored_files',
    'subscription_payments', 'subscriptions', 'super_admins', 'supplier_invoices', 'support_messages', 'support_tickets', 'tenant_modules', 'tenant_request_notes', 'tenants', 'users',
    'vehicles', 'waha_chats', 'waha_messages', 'waha_rules', 'waha_sessions',
  ])
})

test('hashPassword guarda un hash bcrypt, nunca la contraseña', async () => {
  const hash = await User.hashPassword('ClaveSegura2026', { rounds: ROUNDS })
  assert.match(hash, /^\$2[aby]\$04\$.{53}$/)
  assert.notEqual(hash, 'ClaveSegura2026')
  assert.ok(await bcrypt.compare('ClaveSegura2026', hash))
})

test('dos usuarios con la misma contraseña tienen hashes distintos (sal aleatoria)', async () => {
  const a = await User.hashPassword('MismaClave123', { rounds: ROUNDS })
  const b = await User.hashPassword('MismaClave123', { rounds: ROUNDS })
  assert.notEqual(a, b)
})

test('rechaza contraseñas cortas y las que bcrypt truncaría (más de 72 bytes)', async () => {
  await assert.rejects(User.hashPassword('corta'), ValidationError)
  await assert.rejects(User.hashPassword('ñ'.repeat(37)), ValidationError) // 74 bytes
})

test('createUser guarda un hash y trata un correo malicioso como un dato más (sin inyección)', async () => {
  const evil = "x@x.cr'); DROP TABLE users; --"
  const created = await makeUser(clinic.id, evil)
  assert.equal(created.email, evil.toLowerCase())
  assert.equal((created as Record<string, unknown>).passwordHash, undefined)

  const stored = await User.scope('withPassword').findOne({ where: { tenantId: clinic.id, email: evil.toLowerCase() } })
  assert.ok(stored && stored.passwordHash !== 'ClaveSegura2026')
  assert.ok(await bcrypt.compare('ClaveSegura2026', stored.passwordHash))
  assert.ok((await User.count()) >= 1, 'la tabla users sigue existiendo')
})

test('un usuario consultado normalmente no trae el hash', async () => {
  const created = await makeUser(clinic.id, 'sinhash@clinica.cr')
  const found = await User.findOne({ where: { id: created.id } })
  assert.equal(found?.passwordHash, undefined)
})

test('matchesPassword solo acepta la clave correcta y nunca sin cuenta', async () => {
  const hash = await User.hashPassword('ClaveSegura2026', { rounds: ROUNDS })
  assert.equal(await matchesPassword(hash, 'ClaveSegura2026', { rounds: ROUNDS }), true)
  assert.equal(await matchesPassword(hash, 'otraClave99', { rounds: ROUNDS }), false)
  assert.equal(await matchesPassword(null, 'ClaveSegura2026', { rounds: ROUNDS }), false)
  assert.equal(await matchesPassword(hash, 'x'.repeat(80), { rounds: ROUNDS }), false)
})

test('aísla los tenants: un usuario no se puede leer desde otro negocio', async () => {
  const created = await makeUser(clinic.id, 'ana@clinica.cr')
  await makeUser(hotel.id, 'ana@clinica.cr', 'OtraClave2026')
  assert.equal((await User.findPublicById(clinic.id, created.id))?.email, 'ana@clinica.cr')
  assert.equal(await User.findPublicById(hotel.id, created.id), null)
})

test('no permite el mismo correo dos veces dentro de un negocio', async () => {
  await makeUser(clinic.id, 'repetido@clinica.cr')
  await assert.rejects(makeUser(clinic.id, 'repetido@clinica.cr'), { name: 'SequelizeUniqueConstraintError' })
})

test('rehashIfWeak renueva el hash solo si se subió el costo de bcrypt', async () => {
  const hash = await User.hashPassword('ClaveSegura2026', { rounds: ROUNDS })
  assert.equal(await rehashIfWeak(hash, 'ClaveSegura2026', { rounds: ROUNDS }), null)
  const renewed = await rehashIfWeak(hash, 'ClaveSegura2026', { rounds: 5 })
  assert.equal(bcrypt.getRounds(renewed ?? ''), 5)
})

test('Tenant.findActiveBySlug solo ve negocios en prueba o activos', async () => {
  assert.equal((await Tenant.findActiveBySlug('clinica-vida'))?.name, 'Clínica Vida')
  await Tenant.create({ slug: 'suspendido', name: 'Suspendido', status: 'suspended' })
  assert.equal(await Tenant.findActiveBySlug('suspendido'), null)
  assert.equal(await Tenant.findActiveBySlug(undefined), null)
})

test('valida datos del tenant: slug y color de marca', async () => {
  await assert.rejects(Tenant.create({ slug: 'Slug Malo', name: 'X' }))
  await assert.rejects(Tenant.create({ slug: 'color-malo', name: 'X', primaryColor: 'azul' }))
})

test('pedido con líneas: relaciones, total calculado y borrado en cascada', async () => {
  const customer = await m.Customer.create({ tenantId: clinic.id, fullName: 'Cliente Uno' })
  const product = await m.Product.create({ tenantId: clinic.id, sku: 'SKU-1', name: 'Crema', price: '5000.00', stock: 10 })
  const order = await m.Order.create({
    tenantId: clinic.id, customerId: customer.id, orderNumber: 'CV-2026-000001',
    subtotal: '10000.00', tax: '1300.00', total: '11300.00',
  })
  await m.OrderItem.create({ tenantId: clinic.id, orderId: order.id, productId: product.id, quantity: 2, unitPrice: '5000.00' })

  const loaded = await m.Order.findByPk(order.id, { include: [{ model: m.OrderItem, as: 'items' }] })
  assert.equal(loaded?.items?.length, 1)
  assert.equal(loaded?.items?.[0].lineTotal, '10000.00')

  await assert.rejects(
    m.Order.create({ tenantId: clinic.id, customerId: customer.id, orderNumber: 'X', subtotal: '10', tax: '1', total: '99' }),
    /total debe ser/,
  )
  await order.destroy()
  assert.equal(await m.OrderItem.count({ where: { orderId: order.id } }), 0)
})
