import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { Sequelize } from 'sequelize'
import type { LlmClient } from 'bva-agents'

process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS ??= '4'
process.env.BVA_PLATFORM_TENANT_SLUG = 'bva'

const { initModels } = await import('../src/models/index.js')
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')
const { signSessionToken } = await import('../src/utils/jwt.js')
const { setLlmClientForTests, syncAgentCatalog } = await import('../src/services/agentService.js')
const { createAgentDataPort } = await import('../src/services/agentDataPort.js')
const { setExternalFetchForTests, getExchangeRate, getWeather } = await import('../src/services/externalData.js')

const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(sequelize)
const DAY = 86_400_000
const today = new Date()
const isoDay = (offset: number) => new Date(today.getTime() + offset * DAY).toISOString().slice(0, 10)

let server: Server
let baseUrl = ''
let shop: InstanceType<typeof m.Tenant>
let other: InstanceType<typeof m.Tenant>
let bva: InstanceType<typeof m.Tenant>
let shopSession = ''
let bvaSession = ''

/** Abre una sesión real en el servidor y devuelve la cookie (nombre=valor), como tras iniciar sesión. */
async function sessionCookie(id: unknown, tenantId: unknown, role: string): Promise<string> {
  const session = await m.Session.start({ kind: 'user', subjectId: String(id), tenantId: String(tenantId), ip: '127.0.0.1', userAgent: 'test' })
  const token = signSessionToken({ subjectId: String(id), sessionId: session.id, kind: 'user', tenantId: String(tenantId), role }, session.expiresAt, config.jwt)
  return `${config.session.cookieName}=${token}`
}

/** La plataforma usa la cookie (y el navegador manda Origin); n8n usa el token de agente en la cabecera. */
const authHeaders = (auth?: string): Record<string, string> =>
  !auth ? {} : auth.startsWith('bva_agt_') ? { authorization: `Bearer ${auth}` } : { cookie: auth, origin: config.corsOrigins[0] }

async function api(method: string, path: string, auth: string, body?: unknown) {
  const response = await fetch(`${baseUrl}/api${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...authHeaders(auth) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await response.text()
  return { status: response.status, body: text ? JSON.parse(text) : null }
}

const license = async (tenantId: unknown, code: string) => {
  const agent = await m.Agent.findOne({ where: { code } })
  await m.AgentLicense.create({ tenantId: tenantId as string, agentId: agent!.id, activeFrom: new Date(Date.now() - 1000) })
}

/**
 * IA simulada que se comporta como la real: primero consulta la herramienta obligatoria con los
 * datos de la entrada y después entrega un resultado armado con lo que le devolvió.
 */
const fakeLlm: LlmClient = {
  async chat(request) {
    const isFollowUp = String(request.messages[0].content).includes('Seguimiento de clientes')
    // La entrada y los resultados de herramientas llegan delimitados con <datos>…</datos>.
    const unwrap = (content: string) => content.replace(/<\/?datos>/g, '')
    const input = JSON.parse(unwrap(String(request.messages[1].content).split('\n').slice(1).join('\n'))) as Record<string, string>
    const toolReply = request.messages.findLast((msg) => msg.role === 'tool')
    const toolCall = (name: string, args: unknown) => ({
      message: { content: null, tool_calls: [{ id: `c${request.messages.length}`, type: 'function' as const, function: { name, arguments: JSON.stringify(args) } }] },
      usage: { promptTokens: 1, completionTokens: 1, cacheHitTokens: 0 },
    })
    if (!toolReply) {
      return isFollowUp
        ? toolCall('estado_clientes', { desde: input.desde, hasta: input.hasta })
        : toolCall('citas_del_dia', { fecha: input.fecha })
    }
    const data = JSON.parse(unwrap(String(toolReply.content))) as Array<Record<string, unknown>>
    return toolCall(
      'entregar_resultado',
      isFollowUp
        ? { clientes: data.map((c) => ({ empresa: c.tenant, riesgo: 'medio', motivo: 'Revisar uso', accion: 'Llamar' })), resumen: 'ok' }
        : { mensajes: [], sinContacto: [], resumen: 'Sin citas' },
    )
  },
}

before(async () => {
  await sequelize.sync({ force: true })
  await syncAgentCatalog()
  shop = await m.Tenant.create({ slug: 'tienda-sol', name: 'Tienda Sol', status: 'active', industry: 'ecommerce' })
  other = await m.Tenant.create({ slug: 'otra', name: 'Otra Empresa', status: 'active' })
  bva = await m.Tenant.create({ slug: 'bva', name: 'BVA Business Solutions', status: 'active', isPlatform: true })
  const owner = await m.User.createUser({ tenantId: shop.id, email: 'a@sol.cr', password: 'ClaveSegura2026', fullName: 'Ana', role: 'owner' }, { rounds: 4 })
  const bvaOwner = await m.User.createUser({ tenantId: bva.id, email: 'equipo@bva.cr', password: 'ClaveSegura2026', fullName: 'BVA', role: 'owner' }, { rounds: 4 })
  shopSession = await sessionCookie(owner.id, shop.id, 'owner')
  bvaSession = await sessionCookie(bvaOwner.id, bva.id, 'owner')
  await license(shop.id, 'seguimiento')
  await license(shop.id, 'citas')
  await license(bva.id, 'seguimiento')
  await m.Subscription.create({
    tenantId: shop.id, plan: 'starter', status: 'active', price: '25000.00', currentPeriodStart: isoDay(-25), currentPeriodEnd: isoDay(5),
  })
  setLlmClientForTests(fakeLlm)
  server = createApp().listen(0)
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

after(async () => {
  server.close()
  setExternalFetchForTests(null)
  await sequelize.close()
})

/* ---------- Agente interno de BVA ---------- */

test('el agente interno de BVA no existe para una empresa cliente, aunque tenga licencia', async () => {
  const list = await api('GET', '/agents', shopSession)
  assert.ok(!list.body.agents.some((a: { code: string }) => a.code === 'seguimiento'))
  assert.equal((await api('POST', '/agents/clients/run', shopSession, {})).status, 404)
  assert.equal((await api('POST', '/agent-tokens', shopSession, { name: 'x', agents: ['seguimiento'] })).status, 400)
  await assert.rejects(createAgentDataPort(shop.id).clientsHealth(new Date(0), new Date()), /solo está disponible para BVA/)
})

test('la empresa de BVA sí lo ve, lo ejecuta y obtiene solo cifras agregadas de sus clientes', async () => {
  const list = await api('GET', '/agents', bvaSession)
  assert.ok(list.body.agents.some((a: { code: string; canRun: boolean }) => a.code === 'seguimiento' && a.canRun))
  const run = await api('POST', '/agents/clients/run', bvaSession, { dias: 30 })
  assert.equal(run.status, 200)
  assert.equal(run.body.run.agent, 'seguimiento')

  const health = await createAgentDataPort(bva.id, { platform: true }).clientsHealth(new Date(Date.now() - 30 * DAY), new Date(Date.now() + DAY))
  assert.deepEqual(health.map((h) => h.tenant).sort(), ['Otra Empresa', 'Tienda Sol'])
  const sol = health.find((h) => h.tenant === 'Tienda Sol')!
  assert.equal(sol.daysToRenewal, 5)
  assert.equal(sol.licenses, 2)
  assert.equal(sol.users, 1)
  // Sin campos operativos: nada de clientes, pedidos ni correos.
  assert.deepEqual(Object.keys(sol).sort(), [
    'daysToRenewal', 'errors', 'industry', 'lastRunAt', 'licenses', 'periodEnd', 'plan', 'runs', 'status', 'subscriptionStatus', 'tenant', 'users',
  ])
})

test('las fechas por defecto se calculan en el servidor (citas de mañana)', async () => {
  const run = await api('POST', '/agents/appointments/run', shopSession, {})
  assert.equal(run.status, 200)
  assert.match(run.body.run.inputSummary, /^Citas del \d{4}-\d{2}-\d{2} por whatsapp$/)
})

/* ---------- Puerto de datos de los agentes nuevos ---------- */

test('citas, prospectos, inventario y cobros solo ven la empresa propia', async () => {
  const laura = await m.Customer.create({ tenantId: shop.id, fullName: 'Laura Mora', phone: '+50688881234', email: 'l@x.cr' })
  const ajeno = await m.Customer.create({ tenantId: other.id, fullName: 'Ajeno' })
  const service = await m.Service.create({ tenantId: shop.id, name: 'Asesoría', durationMin: 30, price: '10000.00' })
  const tomorrow = new Date(today.getTime() + DAY)
  await m.Appointment.create({ tenantId: shop.id, customerId: laura.id, serviceId: service.id, startsAt: tomorrow, endsAt: new Date(tomorrow.getTime() + 1_800_000), price: '10000.00' })
  const port = createAgentDataPort(shop.id)

  const appointments = await port.appointmentsBetween(new Date(today.getTime()), new Date(today.getTime() + 2 * DAY))
  assert.deepEqual(appointments.map((a) => [a.customer, a.phone, a.service]), [['Laura Mora', '+50688881234', 'Asesoría']])

  const lead = await m.Lead.create({ tenantId: shop.id, fullName: 'Pedro', status: 'qualified', estimatedValue: '500000.00' })
  await m.Lead.create({ tenantId: shop.id, fullName: 'Ganado', status: 'won' })
  await m.Lead.create({ tenantId: other.id, fullName: 'De otra', status: 'new' })
  const stale = await port.staleLeads(new Date(Date.now() + DAY), 10)
  assert.deepEqual(stale.map((l) => l.id), [String(lead.id)])

  const product = await m.Product.create({ tenantId: shop.id, sku: 'CAF-1', name: 'Café 1 kg', price: '6000.00', stock: 8 })
  await m.Product.create({ tenantId: shop.id, sku: 'TAZ-1', name: 'Taza', price: '3000.00', stock: 40 })
  const order = await m.Order.create({ tenantId: shop.id, customerId: laura.id, orderNumber: 'P-1', status: 'paid', subtotal: '12000.00', total: '12000.00' })
  await m.OrderItem.create({ tenantId: shop.id, orderId: order.id, productId: product.id, quantity: 2, unitPrice: '6000.00' })
  const cancelled = await m.Order.create({ tenantId: shop.id, customerId: laura.id, orderNumber: 'P-2', status: 'cancelled', subtotal: '6000.00', total: '6000.00' })
  await m.OrderItem.create({ tenantId: shop.id, orderId: cancelled.id, productId: product.id, quantity: 5, unitPrice: '6000.00' })
  const movement = await port.productMovement(new Date(today.getTime() - DAY), new Date(today.getTime() + DAY))
  const cafe = movement.find((p) => p.sku === 'CAF-1')!
  assert.equal(cafe.unitsSold, 2)
  assert.ok(cafe.lastSaleAt)
  assert.equal(movement.find((p) => p.sku === 'TAZ-1')!.unitsSold, 0)

  await m.Receivable.create({ tenantId: shop.id, customerId: laura.id, number: 'F-1', issuedAt: isoDay(-40), dueDate: isoDay(-10), amount: '50000.00', paidAmount: '20000.00', status: 'partial' })
  await m.Receivable.create({ tenantId: shop.id, customerId: laura.id, number: 'F-2', issuedAt: isoDay(-5), dueDate: isoDay(20), amount: '10000.00' })
  await m.Receivable.create({ tenantId: other.id, customerId: ajeno.id, number: 'F-9', issuedAt: isoDay(-40), dueDate: isoDay(-30), amount: '1.00' })
  const receivables = await port.receivables(today, 5, 10)
  assert.equal(receivables.length, 1)
  assert.equal(receivables[0].number, 'F-1')
  assert.equal(receivables[0].balance, '30000.00')
  assert.ok(receivables[0].daysOverdue >= 9 && receivables[0].daysOverdue <= 11)
  assert.deepEqual([receivables[0].hasPhone, receivables[0].hasEmail], [true, true])
  // Total vencido: todas las cuentas vencidas de la empresa, sin las de otras empresas ni las que aún no vencen.
  assert.deepEqual(await port.overdueTotals(today), [{ currency: 'CRC', balance: '30000.00', accounts: 1 }])
})

test('cuentas por cobrar valida montos y fechas', async () => {
  const customer = await m.Customer.findOne({ where: { tenantId: shop.id } })
  await assert.rejects(m.Receivable.create({ tenantId: shop.id, customerId: customer!.id, number: 'X-1', issuedAt: isoDay(0), dueDate: isoDay(-1), amount: '1.00' }))
  await assert.rejects(m.Receivable.create({ tenantId: shop.id, customerId: customer!.id, number: 'X-2', issuedAt: isoDay(0), dueDate: isoDay(1), amount: '1.00', paidAmount: '2.00' }))
})

test('ocupación cuenta solo las noches dentro del rango', async () => {
  const cabin = await m.Property.create({ tenantId: shop.id, name: 'Cabina 1', capacity: 4, basePrice: '40000.00' })
  const customer = await m.Customer.findOne({ where: { tenantId: shop.id } })
  // Reserva del 28 de nov al 3 de dic: dentro de diciembre caen 2 noches (1 y 2).
  await m.Booking.create({ tenantId: shop.id, propertyId: cabin.id, customerId: customer!.id, checkIn: '2026-11-28', checkOut: '2026-12-03', totalAmount: '200000.00', status: 'confirmed' })
  await m.Booking.create({ tenantId: shop.id, propertyId: cabin.id, customerId: customer!.id, checkIn: '2026-12-10', checkOut: '2026-12-12', totalAmount: '80000.00', status: 'cancelled' })
  const [report] = await createAgentDataPort(shop.id).occupancy(new Date('2026-12-01T00:00:00Z'), new Date('2026-12-11T00:00:00Z'))
  assert.deepEqual([report.nightsBooked, report.nightsAvailable, report.occupancy, report.bookings], [2, 10, 20, 1])
})

test('logística: despachos del día con camión y conductor, y flota activa', async () => {
  const truck = await m.Vehicle.create({ tenantId: shop.id, plate: 'C-123456', name: 'Isuzu', capacityKg: 3000 })
  await m.Vehicle.create({ tenantId: shop.id, plate: 'C-999999', name: 'Viejo', status: 'inactive' })
  const driver = await m.Driver.create({ tenantId: shop.id, fullName: 'Carlos', licenseExpiresAt: '2027-05-01' })
  const at = new Date(today.getTime() + DAY)
  await m.Dispatch.create({ tenantId: shop.id, reference: 'D-1', destination: 'Heredia centro', zone: 'Heredia', scheduledFor: at, weightKg: 800, vehicleId: truck.id, driverId: driver.id, status: 'assigned' })
  await m.Dispatch.create({ tenantId: other.id, reference: 'D-1', destination: 'Ajeno', scheduledFor: at })
  const port = createAgentDataPort(shop.id)
  const dispatches = await port.dispatchesBetween(new Date(at.getTime() - 1000), new Date(at.getTime() + 1000))
  assert.deepEqual(dispatches.map((d) => [d.reference, d.vehicle, d.driver, d.weightKg]), [['D-1', 'C-123456', 'Carlos', 800]])
  const fleet = await port.fleet()
  assert.deepEqual(fleet.vehicles.map((v) => v.plate), ['C-123456'])
  assert.deepEqual(fleet.drivers.map((d) => d.fullName), ['Carlos'])
})

/* ---------- Fuentes externas ---------- */

test('tipo de cambio y clima: formato, caché y sin datos de la empresa en la URL', async () => {
  const urls: string[] = []
  setExternalFetchForTests((async (url: string) => {
    urls.push(url)
    if (url.includes('hacienda')) return new Response(JSON.stringify({ venta: { fecha: '2026-11-24', valor: 445.2 }, compra: { fecha: '2026-11-24', valor: 440.9 } }))
    if (url.includes('geocoding') && url.includes('Nowhere')) return new Response(JSON.stringify({}))
    if (url.includes('geocoding')) return new Response(JSON.stringify({ results: [{ name: 'Liberia', latitude: 10.6, longitude: -85.4, admin1: 'Guanacaste' }] }))
    return new Response(JSON.stringify({
      daily: { time: ['2026-11-24'], weather_code: [95], temperature_2m_max: [35], temperature_2m_min: [23], precipitation_probability_max: [80] },
    }))
  }) as unknown as typeof fetch)

  const rate = await getExchangeRate()
  assert.deepEqual([rate.buy, rate.sell, rate.date], [440.9, 445.2, '2026-11-24'])
  await getExchangeRate()
  assert.equal(urls.filter((u) => u.includes('hacienda')).length, 1, 'la segunda consulta sale de la caché')

  const weather = await getWeather('Liberia', 1)
  assert.deepEqual(weather.days[0], { date: '2026-11-24', summary: 'Tormenta eléctrica', tempMax: 35, tempMin: 23, rainProbability: 80 })
  assert.equal(weather.region, 'Guanacaste')
  assert.ok(urls.some((u) => u.includes('countryCode=CR')))
  assert.deepEqual((await getWeather('Nowhere', 1)).days, [])
  assert.ok(urls.every((u) => !u.includes('tienda') && !u.includes('Laura')))
})
