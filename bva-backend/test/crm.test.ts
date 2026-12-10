import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { Sequelize } from 'sequelize'

process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS = '4'
process.env.TRUST_PROXY = '1'
process.env.RATE_LIMIT_LOGIN = '1000'
process.env.CORS_ORIGIN = 'http://localhost:5173'
process.env.MAIL_LOG = 'off'
delete process.env.SMTP_HOST

const { initModels } = await import('../src/models/index.js')
const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(sequelize)
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')
const { csvCell } = await import('../src/utils/csv.js')
const { devOutbox } = await import('../src/services/mailer.js')

const ORIGIN = 'http://localhost:5173'
const PASSWORD = 'ClaveSegura2026'
const ALL = ['crm', 'appointments', 'tourism', 'commerce']
let server: http.Server
let port = 0

type Reply = { status: number; headers: http.IncomingHttpHeaders; body: any; cookie: string | null }

function call(method: string, path: string, { body, cookie, ip = '10.9.9.9' }: { body?: unknown; cookie?: string; ip?: string } = {}): Promise<Reply> {
  return new Promise((resolve, reject) => {
    const payload = body === undefined ? (method === 'GET' ? undefined : '{}') : JSON.stringify(body)
    const headers: Record<string, string> = { 'x-forwarded-for': ip, origin: ORIGIN }
    if (cookie) headers.cookie = cookie
    if (payload !== undefined) {
      headers['content-type'] = 'application/json'
      headers['content-length'] = String(Buffer.byteLength(payload))
    }
    const req = http.request({ host: '127.0.0.1', port, method, path: `/api${path}`, headers }, (res) => {
      let text = ''
      res.setEncoding('utf8')
      res.on('data', (chunk) => (text += chunk))
      res.on('end', () => {
        const session = (res.headers['set-cookie'] ?? []).find((c) => c.startsWith(`${config.session.cookieName}=`))
        let parsed: unknown = text
        try { parsed = text ? JSON.parse(text) : null } catch { /* CSV */ }
        resolve({ status: res.statusCode ?? 0, headers: res.headers, body: parsed, cookie: session ? session.split(';')[0]! : null })
      })
    })
    req.on('error', reject)
    if (payload !== undefined) req.write(payload)
    req.end()
  })
}

type Company = { id: number; slug: string; owner: string; agent: string; viewer: string }
let a: Company
let b: Company
let off: Company

let nextIp = 1
async function login(slug: string, email: string): Promise<string> {
  const res = await call('POST', '/auth/login', { body: { tenantSlug: slug, email, password: PASSWORD }, ip: `10.20.0.${nextIp++}` })
  assert.equal(res.status, 200, JSON.stringify(res.body))
  return res.cookie!
}

async function makeCompany(slug: string, modules: string[]): Promise<Company> {
  const tenant = await m.Tenant.create({ slug, name: `Empresa ${slug}`, status: 'active' })
  await m.Subscription.create({ tenantId: tenant.id, plan: 'starter', status: 'active', price: '100', currentPeriodStart: '2020-01-01', currentPeriodEnd: '2099-01-01' })
  for (const moduleKey of modules) await m.TenantModule.create({ tenantId: tenant.id, moduleKey, enabled: true })
  const cookies: Record<string, string> = {}
  for (const role of ['owner', 'agent', 'viewer']) {
    const email = `${role}@${slug}.cr`
    await m.User.createUser({ tenantId: tenant.id, email, password: PASSWORD, fullName: `Persona ${role}`, role }, { rounds: 4 })
    cookies[role] = await login(slug, email)
  }
  return { id: Number(tenant.id), slug, owner: cookies.owner!, agent: cookies.agent!, viewer: cookies.viewer! }
}

/** Crea un recurso y devuelve el objeto de la respuesta. */
async function create(path: string, key: string, cookie: string, body: unknown) {
  const res = await call('POST', path, { cookie, body })
  assert.equal(res.status, 201, `${path}: ${JSON.stringify(res.body)}`)
  return res.body[key]
}

before(async () => {
  await sequelize.sync({ force: true })
  server = createApp().listen(0, '127.0.0.1')
  await new Promise((r) => server.once('listening', r))
  port = (server.address() as AddressInfo).port
  a = await makeCompany('crm-a', ALL)
  b = await makeCompany('crm-b', ALL)
  off = await makeCompany('crm-off', [])
})
after(() => { server.close() })

test('C2: colaboradores aislados y dueño con acceso completo', async () => {
  const company = await makeCompany('crm-scope', ALL)
  const other = await m.User.createUser({ tenantId: company.id, email: 'otro@scope.cr', password: PASSWORD, fullName: 'Otro colaborador', role: 'agent' }, { rounds: 4 })
  const cookieB = await login(company.slug, other.email)
  const userA = await m.User.findOne({ where: { tenantId: company.id, email: `agent@${company.slug}.cr` } })
  const own = await create('/crm/customers', 'customer', company.agent, { fullName: 'Cliente exclusivo A', createdBy: other.id })
  const foreign = await create('/crm/customers', 'customer', cookieB, { fullName: 'Cliente exclusivo B' })
  const leadA = await create('/crm/leads', 'lead', company.agent, { fullName: 'Oportunidad exclusiva A', assignedTo: null })
  const leadB = await create('/crm/leads', 'lead', cookieB, { fullName: 'Oportunidad exclusiva B' })
  assert.equal(String((await m.Customer.findByPk(own.id))!.createdBy), String(userA!.id))
  assert.equal(String(leadA.assignedTo), String(userA!.id))
  for (const [cookie, hiddenCustomer, hiddenLead] of [[company.agent, foreign, leadB], [cookieB, own, leadA]] as const) {
    for (const [resource, hidden] of [['customers', hiddenCustomer], ['leads', hiddenLead]] as const) {
      assert.equal((await call('GET', `/crm/${resource}`, { cookie })).body.total, 1)
      assert.equal((await call('PATCH', `/crm/${resource}/${hidden.id}`, { cookie, body: { fullName: 'Robado' } })).status, 404)
      const csv = await call('GET', `/crm/${resource}?format=csv`, { cookie })
      assert.equal(csv.status, 200)
      assert.equal(csv.body.includes(hidden.fullName), false)
      assert.equal((await call('GET', `/crm/${resource}?q=${encodeURIComponent(hidden.fullName)}`, { cookie })).body.total, 0)
    }
    assert.equal((await call('GET', `/crm/customers/${hiddenCustomer.id}`, { cookie })).status, 404)
    assert.equal((await call('POST', `/crm/leads/${hiddenLead.id}/convert`, { cookie })).status, 404)
    assert.equal((await call('GET', '/customers/lookup', { cookie })).body.items.length, 1)
  }
  for (const path of ['customers', 'leads']) {
    assert.equal((await call('GET', `/crm/${path}`, { cookie: company.owner })).body.total, 2)
    const csv = await call('GET', `/crm/${path}?format=csv`, { cookie: company.owner })
    assert.equal(csv.status, 200)
    assert.match(csv.body, /exclusiv[ao] B/)
  }
  assert.equal((await call('GET', `/crm/customers/${foreign.id}`, { cookie: company.owner })).status, 200)
  assert.equal((await call('PATCH', `/crm/leads/${leadB.id}`, { cookie: company.owner, body: { status: 'qualified' } })).status, 200)
  await m.Lead.update({ customerId: own.id }, { where: { id: leadB.id } })
  const detail = await call('GET', `/crm/customers/${own.id}`, { cookie: company.agent })
  assert.deepEqual(detail.body.history.leads, [])
  const funnel = await call('GET', '/crm/leads/funnel', { cookie: company.agent })
  assert.equal(funnel.body.stages.reduce((sum: number, stage: { count: number }) => sum + stage.count, 0), 1)
})

test('C2: clientes vinculados por oportunidad, cita, reserva o pedido asignado', async () => {
  const company = await makeCompany('crm-links', ALL)
  const user = await m.User.findOne({ where: { tenantId: company.id, role: 'agent' } })
  const tenantId = company.id
  const assignedTo = user!.id
  const customers = await Promise.all(['lead', 'appointment', 'staff', 'booking', 'order', 'old'].map((name) => m.Customer.create({ tenantId, fullName: name })))
  const [lead, appointment, professional, booking, order, old] = customers
  await m.Lead.create({ tenantId, assignedTo, customerId: lead!.id, fullName: 'Vínculo' })
  const service = await m.Service.create({ tenantId, name: 'Consulta', durationMin: 30, price: '100.00' })
  const staff = await m.Staff.create({ tenantId, userId: assignedTo, fullName: 'Profesional' })
  const dates = { startsAt: new Date('2027-01-01T12:00:00Z'), endsAt: new Date('2027-01-01T12:30:00Z') }
  await m.Appointment.create({ tenantId, assignedTo, customerId: appointment!.id, serviceId: service.id, price: '100.00', ...dates })
  await m.Appointment.create({ tenantId, staffId: staff.id, customerId: professional!.id, serviceId: service.id, price: '100.00', ...dates })
  const property = await m.Property.create({ tenantId, name: 'Cabina', capacity: 2, basePrice: '100.00' })
  await m.Booking.create({ tenantId, assignedTo, customerId: booking!.id, propertyId: property.id, checkIn: '2027-01-01', checkOut: '2027-01-02', totalAmount: '100.00' })
  await m.Order.create({ tenantId, assignedTo, customerId: order!.id, orderNumber: 'C2-1', subtotal: '100.00', total: '100.00' })
  const list = await call('GET', '/crm/customers', { cookie: company.agent })
  assert.equal(list.body.total, 5)
  for (const customer of customers.slice(0, 5)) {
    assert.equal((await call('GET', `/crm/customers/${customer.id}`, { cookie: company.agent })).status, 200)
    assert.equal((await call('PATCH', `/crm/customers/${customer.id}`, { cookie: company.agent, body: { notes: 'Permitido' } })).status, 200)
  }
  assert.equal((await call('GET', `/crm/customers/${old!.id}`, { cookie: company.agent })).status, 404)
  assert.equal((await call('GET', '/crm/customers', { cookie: company.owner })).body.total, 6)
})

test('requireModule: sin el módulo activo ninguna ruta del CRM responde', async () => {
  const paths = [
    '/crm/customers', '/crm/leads', '/agenda/appointments', '/agenda/services', '/tourism/properties', '/tourism/bookings',
    '/commerce/products', '/commerce/orders', '/receivables', '/logistics/dispatches', '/customers/lookup',
  ]
  for (const path of paths) assert.equal((await call('GET', path, { cookie: off.owner })).status, 403, path)
  assert.equal((await call('POST', '/crm/customers', { cookie: off.owner, body: { fullName: 'X' } })).status, 403)
  assert.equal((await call('GET', '/crm/customers')).status, 401)
  const stats = await call('GET', '/tenant/stats', { cookie: off.owner })
  assert.equal(stats.status, 200)
  assert.equal(stats.body.stats.crm, undefined)
  assert.equal(stats.body.stats.requests.weeks.length, 8)
})

test('clientes: el tenant sale de la sesión, sin asignación masiva ni acceso a ids ajenos (IDOR)', async () => {
  const mine = await create('/crm/customers', 'customer', a.agent, {
    fullName: 'María Rojas Solano', email: 'maria@correo.cr', phone: '8888-8888', tenantId: b.id, id: 999,
  })
  assert.notEqual(Number(mine.id), 999)
  assert.equal((await m.Customer.findByPk(mine.id))!.tenantId, a.id)
  assert.equal((await call('GET', `/crm/customers/${mine.id}`, { cookie: b.owner })).status, 404)
  assert.equal((await call('PATCH', `/crm/customers/${mine.id}`, { cookie: b.owner, body: { fullName: 'Robado' } })).status, 404)
  assert.equal((await call('DELETE', `/crm/customers/${mine.id}`, { cookie: b.owner })).status, 404)
  assert.equal((await call('GET', '/crm/customers', { cookie: b.owner })).body.items.length, 0)
  assert.equal((await call('GET', '/crm/customers?q=maria', { cookie: a.owner })).body.total, 1)
  assert.equal((await call('GET', '/crm/customers?status=otro', { cookie: a.owner })).status, 400)
  assert.equal((await m.AuditLog.count({ where: { action: 'crm.customer.create', tenantId: a.id } })), 1)
})

test('roles: el visor solo lee y sin datos personales; el colaborador no elimina', async () => {
  const list = await call('GET', '/crm/customers', { cookie: a.viewer })
  assert.equal(list.status, 200)
  assert.equal(list.body.items[0].fullName, 'María S.')
  assert.equal(list.body.items[0].email, null)
  assert.equal(list.body.items[0].phone, null)
  // El visor no puede averiguar un correo probando búsquedas.
  assert.equal((await call('GET', '/crm/customers?q=maria@correo', { cookie: a.viewer })).body.total, 0)
  assert.equal((await call('POST', '/crm/customers', { cookie: a.viewer, body: { fullName: 'X' } })).status, 403)
  assert.equal((await call('GET', '/customers/lookup', { cookie: a.viewer })).status, 403)
  const id = list.body.items[0].id
  assert.equal((await call('DELETE', `/crm/customers/${id}`, { cookie: a.agent })).status, 403)
  assert.equal((await call('PATCH', `/crm/customers/${id}`, { cookie: a.agent, body: { isActive: false } })).status, 403)
  assert.equal((await call('GET', '/billing/subscription', { cookie: a.agent })).status, 403)
  assert.equal((await call('GET', '/billing/subscription', { cookie: a.owner })).status, 200)
})

test('prospectos: embudo, conversión a cliente y conversión de una solicitud de la propia empresa', async () => {
  const lead = await create('/crm/leads', 'lead', a.owner, { fullName: 'Luis Mora', email: 'luis@correo.cr', estimatedValue: 1500 })
  assert.equal((await call('PATCH', `/crm/leads/${lead.id}`, { cookie: b.owner, body: { status: 'lost' } })).status, 404)
  const funnel = await call('GET', '/crm/leads/funnel', { cookie: a.owner })
  assert.deepEqual(funnel.body.stages.find((s: any) => s.status === 'new'), { status: 'new', count: 1, value: '1500.00' })
  const converted = await call('POST', `/crm/leads/${lead.id}/convert`, { cookie: a.owner })
  assert.equal(converted.status, 200, JSON.stringify(converted.body))
  assert.equal(converted.body.lead.status, 'won')
  assert.equal((await call('POST', `/crm/leads/${lead.id}/convert`, { cookie: a.owner })).status, 409)

  const request = await m.ClientRequest.create({ tenantId: a.id, type: 'contact', name: 'Ana Vega', email: 'ana@correo.cr', phone: 'llámeme', message: 'Quiero info' })
  const path = `/crm/requests/${request.id}/convert`
  assert.equal((await call('POST', path, { cookie: b.owner, body: { as: 'customer' } })).status, 404)
  const asLead = await call('POST', path, { cookie: a.agent, body: { as: 'lead' } })
  assert.equal(asLead.status, 201, JSON.stringify(asLead.body))
  assert.equal(asLead.body.lead.phone, null)
  assert.equal((await call('POST', path, { cookie: a.agent, body: { as: 'lead' } })).status, 409)
  assert.equal((await call('POST', path, { cookie: a.agent, body: { as: 'customer' } })).status, 201)
  assert.equal((await call('POST', path, { cookie: a.agent, body: { as: 'customer' } })).body.reused, true)
})

test('citas: sin choques del mismo profesional, reprogramar, cancelar y referencias ajenas', async () => {
  const service = await create('/agenda/services', 'service', a.owner, { name: 'Consulta', durationMin: 60, price: 25000 })
  const staff = await create('/agenda/staff', 'staff', a.owner, { fullName: 'Dra. Solís' })
  assert.equal((await call('POST', '/agenda/services', { cookie: a.agent, body: { name: 'Otro', durationMin: 30, price: 1 } })).status, 403)
  const base = { serviceId: service.id, staffId: staff.id, customer: { fullName: 'Paciente Uno' } }
  const first = await create('/agenda/appointments', 'appointment', a.agent, { ...base, startsAt: '2026-12-01T15:00:00Z', price: 1 })
  assert.equal(first.price, '25000.00') // el precio sale del catálogo
  const clash = await call('POST', '/agenda/appointments', { cookie: a.agent, body: { ...base, startsAt: '2026-12-01T15:30:00Z' } })
  assert.equal(clash.status, 409)
  const second = await create('/agenda/appointments', 'appointment', a.agent, { ...base, startsAt: '2026-12-01T16:00:00Z' })
  assert.equal((await call('PATCH', `/agenda/appointments/${second.id}`, { cookie: a.agent, body: { startsAt: '2026-12-01T15:15:00Z' } })).status, 409)
  assert.equal((await call('POST', `/agenda/appointments/${first.id}/cancel`, { cookie: a.agent })).status, 403)
  assert.equal((await call('PATCH', `/agenda/appointments/${first.id}`, { cookie: a.agent, body: { status: 'cancelled' } })).status, 403)
  assert.equal((await call('POST', `/agenda/appointments/${first.id}/cancel`, { cookie: a.owner })).status, 204)
  assert.equal((await call('PATCH', `/agenda/appointments/${second.id}`, { cookie: a.agent, body: { startsAt: '2026-12-01T15:15:00Z' } })).status, 200)
  // Otra empresa no puede usar el servicio, el profesional ni la cita.
  const foreign = await call('POST', '/agenda/appointments', { cookie: b.owner, body: { ...base, startsAt: '2026-12-02T15:00:00Z' } })
  assert.equal(foreign.status, 404)
  assert.equal((await call('POST', `/agenda/appointments/${second.id}/cancel`, { cookie: b.owner })).status, 404)
  const range = await call('GET', '/agenda/appointments?from=2026-12-01T00:00:00Z&to=2026-12-02T00:00:00Z', { cookie: a.owner })
  assert.equal(range.body.total, 2)
  assert.equal((await call('GET', '/agenda/appointments?from=2026-12-01&to=2026-12-02&q=Paciente', { cookie: a.owner })).body.total, 2)
})

test('reservas: sin traslapes, total calculado en el servidor, disponibilidad y ocupación', async () => {
  const cabin = await create('/tourism/properties', 'property', a.owner, { name: 'Cabina', capacity: 2, basePrice: 40000 })
  const stay = (checkIn: string, checkOut: string) => ({ propertyId: cabin.id, customer: { fullName: 'Turista' }, checkIn, checkOut, totalAmount: 1 })
  const booking = await create('/tourism/bookings', 'booking', a.agent, stay('2027-01-10', '2027-01-13'))
  assert.equal(booking.totalAmount, '120000.00')
  assert.equal((await call('POST', '/tourism/bookings', { cookie: a.agent, body: stay('2027-01-12', '2027-01-14') })).status, 409)
  // La salida de una y la llegada de otra el mismo día no chocan.
  const next = await create('/tourism/bookings', 'booking', a.agent, stay('2027-01-13', '2027-01-15'))
  assert.equal((await call('PATCH', `/tourism/bookings/${next.id}`, { cookie: a.agent, body: { checkIn: '2027-01-11' } })).status, 409)
  assert.equal((await call('POST', '/tourism/bookings', { cookie: a.agent, body: { ...stay('2027-02-01', '2027-02-02'), guests: 9 } })).status, 400)
  assert.equal((await call('POST', '/tourism/bookings', { cookie: b.owner, body: stay('2027-03-01', '2027-03-02') })).status, 404)
  const free = await call('GET', '/tourism/availability?from=2027-01-11&to=2027-01-12', { cookie: a.viewer })
  assert.equal(free.body.items[0].available, false)
  const occupancy = await call('GET', '/tourism/occupancy?from=2027-01-10&to=2027-01-20', { cookie: a.owner })
  assert.equal(occupancy.body.bookedNights, 5)
  assert.equal(occupancy.body.rate, 50)
})

test('ventas: total del servidor, stock en transacción, alertas y devolución al cancelar', async () => {
  const coffee = await create('/commerce/products', 'product', a.owner, { sku: 'CAF-1', name: 'Café', price: '1000.50', stock: 10 })
  const cup = await create('/commerce/products', 'product', a.owner, { sku: 'TAZ-1', name: 'Taza', price: 2000, stock: 1 })
  assert.equal((await call('POST', '/commerce/products', { cookie: a.owner, body: { sku: 'CAF-1', name: 'Repetido', price: 1 } })).status, 409)
  const customer = { fullName: 'Compradora' }
  // Si una línea no alcanza, no se guarda nada: ni pedido ni stock.
  const short = await call('POST', '/commerce/orders', { cookie: a.agent, body: { customer, items: [{ productId: coffee.id, quantity: 2 }, { productId: cup.id, quantity: 2 }] } })
  assert.equal(short.status, 409)
  assert.equal((await m.Product.findByPk(coffee.id))!.stock, 10)
  assert.equal(await m.Order.count({ where: { tenantId: a.id } }), 0)
  assert.equal(await m.Customer.count({ where: { tenantId: a.id, fullName: 'Compradora' } }), 0)

  const order = await create('/commerce/orders', 'order', a.agent, { customer, items: [{ productId: coffee.id, quantity: 6, unitPrice: 1 }], total: 1 })
  assert.equal(order.subtotal, '6003.00')
  assert.equal(order.tax, '780.39')
  assert.equal(order.total, '6783.39')
  assert.equal((await m.Product.findByPk(coffee.id))!.stock, 4)
  const low = await call('GET', '/commerce/low-stock', { cookie: a.owner })
  assert.deepEqual(low.body.items.map((p: any) => p.sku).sort(), ['CAF-1', 'TAZ-1'])
  assert.equal((await call('POST', `/commerce/products/${coffee.id}/stock`, { cookie: a.agent, body: { changeQty: -5, reason: 'damage' } })).status, 409)
  assert.equal((await call('POST', `/commerce/products/${coffee.id}/stock`, { cookie: b.owner, body: { changeQty: 1, reason: 'purchase' } })).status, 404)
  assert.equal((await call('POST', '/commerce/orders', { cookie: b.owner, body: { customer, items: [{ productId: coffee.id, quantity: 1 }] } })).status, 400)
  assert.equal((await call('GET', `/commerce/orders/${order.id}`, { cookie: b.owner })).status, 404)
  assert.equal((await call('PATCH', `/commerce/orders/${order.id}`, { cookie: a.agent, body: { status: 'cancelled' } })).status, 403)
  assert.equal((await call('PATCH', `/commerce/orders/${order.id}`, { cookie: a.owner, body: { status: 'cancelled' } })).status, 200)
  assert.equal((await m.Product.findByPk(coffee.id))!.stock, 10)
  assert.equal((await call('PATCH', `/commerce/orders/${order.id}`, { cookie: a.owner, body: { status: 'paid', paymentMethod: 'sinpe' } })).status, 409)
  const kardex = await call('GET', `/commerce/products/${coffee.id}/movements`, { cookie: a.owner })
  assert.deepEqual(kardex.body.items.map((l: any) => l.changeQty), [6, -6, 10])
})

test('cobros: abonos sin superar el saldo y filtro de vencidas', async () => {
  const account = await create('/receivables', 'receivable', a.agent, {
    customer: { fullName: 'Deudor' }, number: 'F-001', issuedAt: '2025-01-01', dueDate: '2025-01-31', amount: 100,
  })
  assert.equal(account.overdue, true)
  assert.equal((await call('GET', '/receivables?status=overdue', { cookie: a.owner })).body.total, 1)
  const pay = (amount: number, cookie = a.agent) => call('POST', `/receivables/${account.id}/payments`, { cookie, body: { amount } })
  assert.equal((await pay(1, b.owner)).status, 404)
  assert.equal((await pay(-5)).status, 400)
  assert.equal((await pay(40.25)).body.receivable.balance, '59.75')
  const over = await pay(60)
  assert.equal(over.status, 400)
  assert.match(over.body.error, /59,75/) // el saldo se escribe como en el panel, no «59.75»
  assert.equal((await pay(59.75)).body.receivable.status, 'paid')
  assert.equal((await pay(1)).status, 409)
  assert.equal((await call('POST', `/receivables/${account.id}/cancel`, { cookie: a.agent })).status, 403)
})

test('logística: asignación, capacidad, estados y recursos de otra empresa', async () => {
  const truck = await create('/logistics/vehicles', 'vehicle', a.owner, { plate: 'cl-123', name: 'Camión', capacityKg: 100 })
  const driver = await create('/logistics/drivers', 'driver', a.owner, { fullName: 'Chofer' })
  const base = { destination: 'San José centro', scheduledFor: '2026-12-05T14:00:00Z' }
  const resources = { vehicleId: truck.id, driverId: driver.id }
  assert.equal((await call('POST', '/logistics/dispatches', { cookie: a.agent, body: { ...base, ...resources, reference: 'D-0', weightKg: 500 } })).status, 409)
  assert.equal((await call('POST', '/logistics/dispatches', { cookie: b.owner, body: { ...base, ...resources, reference: 'D-0' } })).status, 404)
  const dispatch = await create('/logistics/dispatches', 'dispatch', a.agent, { ...base, ...resources, reference: 'D-1' })
  assert.equal(dispatch.status, 'assigned')
  const move = (status: string) => call('PATCH', `/logistics/dispatches/${dispatch.id}`, { cookie: a.agent, body: { status } })
  assert.equal((await move('delivered')).status, 409)
  assert.equal((await move('in_route')).status, 200)
  assert.equal((await m.Vehicle.findByPk(truck.id))!.status, 'in_route')
  assert.equal((await move('delivered')).status, 200)
  assert.equal((await m.Vehicle.findByPk(truck.id))!.status, 'available')
  assert.equal((await call('PATCH', `/logistics/vehicles/${truck.id}`, { cookie: a.agent, body: { name: 'Otro' } })).status, 403)
  assert.equal((await call('PATCH', `/logistics/vehicles/${truck.id}`, { cookie: a.agent, body: { status: 'maintenance' } })).status, 200)
  assert.equal((await call('GET', '/logistics/dispatches', { cookie: a.viewer })).body.items[0].destination, null)
})

test('CSV: descarga con las fórmulas neutralizadas, auditada y sin datos ajenos', async () => {
  assert.equal(csvCell('=1+1'), `"'=1+1"`)
  for (const start of ['+', '-', '@', '\t']) assert.equal(csvCell(`${start}x`), `"'${start}x"`)
  assert.equal(csvCell('di "hola"'), '"di ""hola"""')
  await create('/crm/customers', 'customer', a.owner, { fullName: '=HYPERLINK("http://malo")' })
  const csv = await call('GET', '/crm/customers?format=csv', { cookie: a.owner })
  assert.equal(csv.status, 200)
  assert.match(String(csv.headers['content-type']), /text\/csv/)
  assert.match(String(csv.headers['content-disposition']), /attachment; filename="clientes-/)
  assert.match(csv.body, /"'=HYPERLINK/)
  assert.doesNotMatch((await call('GET', '/crm/customers?format=csv', { cookie: b.owner })).body, /HYPERLINK|Rojas/)
  for (const path of ['/crm/leads', '/agenda/appointments', '/tourism/bookings', '/commerce/products', '/commerce/orders', '/receivables', '/logistics/dispatches']) {
    assert.equal((await call('GET', `${path}?format=csv`, { cookie: a.owner })).status, 200, path)
  }
  assert.ok((await m.AuditLog.count({ where: { action: 'crm.export', tenantId: a.id } })) >= 8)
})

test('indicadores: solo cifras de la propia empresa y de sus módulos', async () => {
  const mine = (await call('GET', '/tenant/stats', { cookie: a.viewer })).body.stats
  assert.ok(mine.crm.customers > 0)
  assert.ok(mine.appointments && mine.tourism && mine.commerce && mine.receivables && mine.logistics)
  const other = (await call('GET', '/tenant/stats', { cookie: b.owner })).body.stats
  assert.equal(other.crm.customers, 0)
  assert.equal(other.commerce.monthOrders, 0)
  // Gráficas: series completas (también los días en 0) y conteos por estado de la propia empresa.
  assert.equal(mine.visits.byDay.length, 30)
  assert.equal(mine.commerce.salesByDay.length, 30)
  assert.equal(mine.appointments.byDay.length, 14)
  assert.equal(mine.appointments.byDay[0].day, mine.date)
  assert.deepEqual(Object.keys(mine.appointments.byStatus), ['scheduled', 'confirmed', 'completed', 'cancelled', 'no_show'])
  assert.deepEqual(Object.keys(mine.commerce.ordersByStatus), ['pending', 'paid', 'shipped', 'delivered', 'cancelled', 'refunded'])
  assert.ok(Object.values(mine.commerce.ordersByStatus as Record<string, number>).some((n) => n > 0))
  assert.equal(Object.values(other.commerce.ordersByStatus as Record<string, number>).reduce((x, y) => x + y, 0), 0)
  assert.deepEqual(Object.keys(mine.crm.leadsByStatus), ['new', 'contacted', 'qualified', 'won', 'lost'])
  assert.deepEqual(Object.keys(mine.requests.byStatus), ['new', 'in_progress', 'won', 'lost', 'closed'])
  const leadTotal = Object.values(mine.crm.leadsByStatus as Record<string, number>).reduce((a, b) => a + b, 0)
  assert.equal(leadTotal, await m.Lead.count({ where: { tenantId: a.id } }))
  assert.ok(other.commerce.salesByDay.every((p: { value: number }) => p.value === 0))
  assert.equal(Object.values(other.crm.leadsByStatus as Record<string, number>).reduce((x, y) => x + y, 0), 0)
  const history = await call('GET', `/crm/customers/${(await m.Customer.findOne({ where: { tenantId: a.id, fullName: 'Deudor' } }))!.id}`, { cookie: a.owner })
  assert.equal(history.body.history.receivables.length, 1)
})

test('C10: sin suscripcion bloquea escrituras y conserva lectura, CSV, perfil y plan', async () => {
  const company = await makeCompany('crm-unpaid', ALL)
  await m.Subscription.destroy({ where: { tenantId: company.id } })
  for (const path of ['/crm/customers', '/crm/leads', '/agenda/appointments', '/commerce/products', '/receivables', '/logistics/vehicles', '/tourism/properties']) {
    const reply = await call('POST', path, { cookie: company.owner, body: {} })
    assert.equal(reply.status, 402, path)
    assert.equal(reply.body.code, 'subscription_inactive')
  }
  for (const path of ['/crm/customers', '/crm/customers?format=csv', '/auth/me', '/account/consents', '/billing/subscription']) {
    assert.equal((await call('GET', path, { cookie: company.owner })).status, 200, path)
  }
})

test('C8: reglas aisladas, validadas y auditadas; solo owner y admin', async () => {
  const rule = await create('/waha/rules', 'rule', a.owner, { contains: 'horario', reply: 'De lunes a viernes', tenantId: b.id })
  assert.equal(Number(rule.tenantId), a.id)
  assert.equal((await call('GET', '/waha/rules', { cookie: b.owner })).body.total, 0)
  assert.equal((await call('PATCH', `/waha/rules/${rule.id}`, { cookie: b.owner, body: { contains: 'robo', reply: 'otro' } })).status, 404)
  assert.equal((await call('DELETE', `/waha/rules/${rule.id}`, { cookie: b.owner })).status, 404)
  for (const cookie of [a.agent, a.viewer]) {
    assert.equal((await call('GET', '/waha/rules', { cookie })).status, 403)
    assert.equal((await call('POST', '/waha/rules', { cookie, body: { contains: 'x', reply: 'y' } })).status, 403)
  }
  assert.equal((await call('POST', '/waha/rules', { cookie: a.owner, body: { contains: '', reply: 'x' } })).status, 400)
  assert.equal((await call('PATCH', `/waha/rules/${rule.id}`, { cookie: a.owner, body: { contains: 'hora', reply: 'Nueva respuesta' } })).status, 200)
  assert.equal((await call('DELETE', `/waha/rules/${rule.id}`, { cookie: a.owner })).status, 204)
  assert.equal(await m.AuditLog.count({ where: { tenantId: a.id, action: 'waha_rule.create' } }), 1)
})

test('C9: borrado auditado conserva historial y respeta permisos y empresas', async () => {
  for (const [resource, key, data] of [
    ['vehicles', 'vehicle', { plate: 'C9-DELETE', name: 'Camión C9' }],
    ['drivers', 'driver', { fullName: 'Conductor C9' }],
  ] as const) {
    const path = `/logistics/${resource}`
    const unused = await create(path, key, a.owner, data)
    assert.equal((await call('DELETE', `${path}/${unused.id}`, { cookie: a.agent })).status, 403)
    assert.equal((await call('DELETE', `${path}/${unused.id}`, { cookie: b.owner })).status, 404)
    const deleted = await call('DELETE', `${path}/${unused.id}`, { cookie: a.owner })
    assert.equal(deleted.status, 200)
    assert.equal(deleted.body.deactivated, false)
    assert.equal((await call('DELETE', `${path}/${unused.id}`, { cookie: a.owner })).status, 404)
    const used = await create(path, key, a.owner, data)
    await create('/logistics/dispatches', 'dispatch', a.owner, {
      reference: `C9-${key}`, destination: 'San José', scheduledFor: '2026-12-03T12:00:00Z',
      [key === 'vehicle' ? 'vehicleId' : 'driverId']: used.id,
    })
    const deactivated = await call('DELETE', `${path}/${used.id}`, { cookie: a.owner })
    assert.equal(deactivated.status, 200)
    assert.equal(deactivated.body.deactivated, true)
    assert.match(deactivated.body.message, /historial/)
    const list = await call('GET', path, { cookie: a.owner })
    assert.equal(list.body.items.find((row: any) => row.id === used.id).status, 'inactive')
    assert.ok(await m.AuditLog.count({ where: { tenantId: a.id, action: `logistics.${key}.deactivate` } }))
  }
})

test('C9: paradas ordenadas, estados y aislamiento entre colaboradores y empresas', async () => {
  const base = { destination: 'Heredia', scheduledFor: '2026-12-04T12:00:00Z' }
  const mine = await create('/logistics/dispatches', 'dispatch', a.agent, { ...base, reference: 'C9-MINE' })
  const other = await create('/logistics/dispatches', 'dispatch', a.owner, { ...base, reference: 'C9-OTHER' })
  const second = await m.User.createUser({ tenantId: a.id, email: 'c9-segundo@crm-a.cr', password: PASSWORD, fullName: 'Segundo colaborador', role: 'agent' }, { rounds: 4 })
  const secondCookie = await login(a.slug, second.email)
  assert.equal((await call('PATCH', `/logistics/dispatches/${other.id}`, { cookie: a.owner, body: { assignedTo: second.id } })).status, 200)
  const path = `/logistics/dispatches/${mine.id}/stops`
  for (const cookie of [b.owner, a.viewer]) {
    assert.equal((await call('POST', path, { cookie, body: { address: 'Ajena' } })).status, cookie === a.viewer ? 403 : 404)
  }
  assert.equal((await call('GET', `/logistics/dispatches/${other.id}/stops`, { cookie: a.agent })).status, 404)
  assert.equal((await call('PATCH', `/logistics/dispatches/${other.id}`, { cookie: a.agent, body: { notes: 'Ajeno' } })).status, 404)
  assert.equal((await call('POST', `/logistics/dispatches/${other.id}/stops`, { cookie: a.agent, body: { address: 'Ajena' } })).status, 404)
  const list = await call('GET', '/logistics/dispatches', { cookie: a.agent })
  assert.ok(list.body.items.every((row: any) => String(row.id) !== String(other.id)))
  assert.equal((await call('POST', path, { cookie: a.agent, body: {} })).status, 400)
  for (const address of ['Primera', 'Segunda', 'Tercera']) {
    assert.equal((await call('POST', path, { cookie: a.agent, body: { address } })).status, 201)
  }
  const stops = (await call('GET', path, { cookie: a.agent })).body.items
  assert.deepEqual(stops.map((s: any) => s.position), [1, 2, 3])
  const ids = stops.map((s: any) => s.id).reverse()
  assert.equal((await call('PATCH', `${path}/reorder`, { cookie: a.agent, body: { ids: [ids[0], ids[0], ids[1]] } })).status, 400)
  assert.equal((await call('PATCH', `${path}/reorder`, { cookie: a.agent, body: { ids } })).status, 200)
  assert.deepEqual((await call('GET', path, { cookie: a.agent })).body.items.map((s: any) => s.id), ids)
  assert.equal((await call('PATCH', `${path}/${ids[0]}`, { cookie: b.owner, body: { status: 'delivered' } })).status, 404)
  assert.equal((await call('GET', path, { cookie: secondCookie })).status, 404)
  assert.equal((await call('PATCH', `${path}/reorder`, { cookie: secondCookie, body: { ids } })).status, 404)
  assert.equal((await call('PATCH', `${path}/${ids[0]}`, { cookie: secondCookie, body: { status: 'delivered' } })).status, 404)
  const foreignStop = await create(`/logistics/dispatches/${other.id}/stops`, 'saved', secondCookie, { address: 'Otra ruta' })
  assert.equal(foreignStop, true)
  const foreignId = (await call('GET', `/logistics/dispatches/${other.id}/stops`, { cookie: secondCookie })).body.items[0].id
  assert.equal((await call('PATCH', `${path}/${foreignId}`, { cookie: a.agent, body: { status: 'delivered' } })).status, 404)
  for (const status of ['delivered', 'failed']) {
    assert.equal((await call('PATCH', `${path}/${ids[0]}`, { cookie: a.agent, body: { status } })).status, 200)
    assert.equal((await call('GET', path, { cookie: a.agent })).body.items[0].status, status)
  }
  assert.equal((await call('PATCH', `${path}/999999`, { cookie: a.agent, body: { status: 'delivered' } })).status, 404)
  assert.equal((await call('PATCH', `/logistics/dispatches/${mine.id}`, { cookie: a.agent, body: { assignedTo: null } })).status, 403)
  assert.equal((await call('GET', '/logistics/assignees', { cookie: a.agent })).status, 403)
  const assignees = (await call('GET', '/logistics/assignees', { cookie: a.owner })).body.items
  assert.ok(assignees.some((user: any) => String(user.id) === String(second.id)))
  assert.ok(assignees.every((user: any) => Object.keys(user).sort().join(',') === 'fullName,id'))
  const user = await m.User.findOne({ where: { tenantId: a.id, role: 'agent' } })
  assert.equal((await call('PATCH', `/logistics/dispatches/${other.id}`, { cookie: a.owner, body: { assignedTo: user!.id } })).status, 200)
  assert.equal((await call('GET', `/logistics/dispatches/${other.id}/stops`, { cookie: a.agent })).status, 200)
  const masked = (await call('GET', path, { cookie: a.viewer })).body.items
  assert.ok(masked.every((s: any) => s.address === null))
})


test('C9: cerrar un despacho no reactiva recursos desactivados por historial', async () => {
  const truck = await create('/logistics/vehicles', 'vehicle', a.owner, { plate: 'C9-CLOSE', name: 'Camion' })
  const driver = await create('/logistics/drivers', 'driver', a.owner, { fullName: 'Conductor cierre' })
  const dispatch = await create('/logistics/dispatches', 'dispatch', a.agent, {
    reference: 'C9-CLOSE', destination: 'Heredia', scheduledFor: '2026-12-04T12:00:00Z', vehicleId: truck.id, driverId: driver.id,
  })
  const path = `/logistics/dispatches/${dispatch.id}`
  assert.equal((await call('PATCH', path, { cookie: a.agent, body: { status: 'in_route' } })).status, 200)
  assert.equal((await call('DELETE', `/logistics/vehicles/${truck.id}`, { cookie: a.owner })).status, 200)
  assert.equal((await call('DELETE', `/logistics/drivers/${driver.id}`, { cookie: a.owner })).status, 200)
  assert.equal((await call('PATCH', path, { cookie: a.agent, body: { status: 'delivered' } })).status, 200)
  assert.equal((await m.Vehicle.findByPk(truck.id))!.status, 'inactive')
  assert.equal((await m.Driver.findByPk(driver.id))!.status, 'inactive')
  assert.equal((await call('POST', `${path}/stops`, { cookie: a.agent, body: { address: 'Cerrada' } })).status, 409)
})

test('pedido nuevo: aviso al dueño y confirmación al cliente con el formato de correo de BVA', async () => {
  const hat = await create('/commerce/products', 'product', a.owner, { sku: 'GOR-1', name: 'Gorra <negra>', price: 8000, stock: 20 })
  const customer = { fullName: 'Cliente Gorras', email: 'gorras@correo.cr', phone: '8888-0000' }
  const order = await create('/commerce/orders', 'order', a.agent, { customer, items: [{ productId: hat.id, quantity: 3 }], paymentMethod: 'sinpe' })
  const find = (to: string) => devOutbox.find((mail) => mail.to === to && mail.subject.includes(order.orderNumber))
  for (let i = 0; i < 50 && !(find('gorras@correo.cr') && find('owner@crm-a.cr')); i++) await new Promise((r) => setTimeout(r, 20))

  const notice = find('owner@crm-a.cr')!
  assert.match(notice.subject, /^Nuevo pedido #/)
  assert.match(notice.text, /Teléfono: 88880000/)
  assert.match(notice.text, /3 × Gorra <negra>/)
  assert.match(notice.html!, /3 × Gorra &lt;negra&gt;/, 'los datos van escapados en el HTML')
  assert.doesNotMatch(notice.html!, /<negra>/)
  assert.match(notice.html!, /SINPE Móvil/)
  assert.match(notice.text, /Total: ₡27 120\n/)

  const confirmation = find('gorras@correo.cr')!
  assert.match(confirmation.subject, /^Recibimos su pedido #/)
  assert.match(confirmation.text, /Hola, Cliente Gorras:/)
  assert.doesNotMatch(confirmation.text, /Teléfono/, 'al cliente no se le repiten sus datos de contacto')
  // Quien registró el pedido no recibe el aviso de su propio pedido.
  assert.equal(devOutbox.some((mail) => mail.to === 'agent@crm-a.cr' && mail.subject.includes(order.orderNumber)), false)
})
