import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { Sequelize } from 'sequelize'

/**
 * El resultado de cada agente en cifras sacadas de la base (sin IA): inventario por agotarse y capital
 * quieto, IVA a pagar, facturas XML de Hacienda registradas solas y aguinaldo del personal.
 */

process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS ??= '4'
process.env.AGENTS_LLM_API_KEY = ''

const { initModels } = await import('../src/models/index.js')
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')
const { signSessionToken } = await import('../src/utils/jwt.js')
const { syncAgentCatalog } = await import('../src/services/agentService.js')
const { seedSamples } = await import('../src/scripts/seedSamples.js')
const { parseHaciendaXml } = await import('../src/services/haciendaXml.js')
const { outOfHours } = await import('../src/services/agentInsights.js')

const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(sequelize)

type Who = 'owner' | 'agent'
const auth = {} as Record<Who, string>
let server: Server
let baseUrl = ''
let tenantId = ''

const KEY = '50614122600310123456700100001010000000123199999999'
const XML = `<?xml version="1.0" encoding="utf-8"?>
<FacturaElectronica xmlns="https://cdn.comprobanteselectronicos.go.cr/xml-schemas/v4.4/facturaElectronica">
  <Clave>${KEY}</Clave>
  <NumeroConsecutivo>00100001010000000123</NumeroConsecutivo>
  <FechaEmision>2026-12-10T09:30:00-06:00</FechaEmision>
  <Emisor><Nombre>Distribuidora Café &amp; Más S.A.</Nombre><Identificacion><Tipo>02</Tipo><Numero>3101234567</Numero></Identificacion></Emisor>
  <Receptor><Nombre>Café Demo</Nombre></Receptor>
  <DetalleServicio>
    <LineaDetalle><NumeroLinea>1</NumeroLinea><Cantidad>10</Cantidad><Detalle>Café en grano 1 kg</Detalle><PrecioUnitario>5000</PrecioUnitario><MontoTotalLinea>56500</MontoTotalLinea></LineaDetalle>
  </DetalleServicio>
  <ResumenFactura><CodigoTipoMoneda><CodigoMoneda>CRC</CodigoMoneda><TipoCambio>1</TipoCambio></CodigoTipoMoneda><TotalVentaNeta>50000</TotalVentaNeta><TotalImpuesto>6500</TotalImpuesto><TotalComprobante>56500</TotalComprobante></ResumenFactura>
  <ds:Signature xmlns:ds="http://www.w3.org/2000/09/xmldsig#"><ds:SignedInfo>firma</ds:SignedInfo></ds:Signature>
</FacturaElectronica>`

async function api(method: string, path: string, who: Who, body?: unknown) {
  const response = await fetch(`${baseUrl}/api${path}`, {
    method,
    headers: { 'content-type': 'application/json', origin: config.corsOrigins[0]!, cookie: auth[who] },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await response.text()
  return { status: response.status, body: text ? JSON.parse(text) : null }
}

const metric = (body: { metrics: { key: string; value: number }[] }, key: string) => body.metrics.find((x) => x.key === key)?.value

before(async () => {
  await sequelize.sync({ force: true })
  await syncAgentCatalog()
  const tenant = await m.Tenant.create({ slug: 'cafe', name: 'Café Demo', status: 'active' })
  tenantId = String(tenant.id)
  for (const moduleKey of ['crm', 'appointments', 'commerce', 'ai_agents']) await m.TenantModule.create({ tenantId, moduleKey, enabled: true })
  await seedSamples(tenant, ['crm', 'appointments', 'commerce'])
  for (const code of ['inventario', 'contable', 'facturas', 'rrhh']) {
    const agent = await m.Agent.findOne({ where: { code } })
    await m.AgentLicense.create({ tenantId, agentId: agent!.id, activeFrom: new Date(Date.now() - 1000) })
  }
  const owner = await m.User.createUser({ tenantId, email: 'duena@cafe.cr', password: 'ClaveSegura2026', fullName: 'Dueña', role: 'owner' }, { rounds: 4 })
  const agent = await m.User.createUser({ tenantId, email: 'colab@cafe.cr', password: 'ClaveSegura2026', fullName: 'Colaborador', role: 'agent' }, { rounds: 4 })
  for (const [who, user] of [['owner', owner], ['agent', agent]] as const) {
    const session = await m.Session.start({ kind: 'user', subjectId: String(user.id), tenantId, ip: '127.0.0.1', userAgent: 'test' })
    auth[who] = `${config.session.cookieName}=${signSessionToken({ subjectId: String(user.id), sessionId: session.id, kind: 'user', tenantId, role: user.role }, session.expiresAt, config.jwt)}`
  }
  server = createApp().listen(0)
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

after(async () => {
  server.close()
  await sequelize.close()
})

test('lee la factura electrónica de Hacienda sin IA', () => {
  const invoice = parseHaciendaXml(XML)
  assert.ok(invoice)
  assert.equal(invoice.key, KEY)
  assert.equal(invoice.supplier, 'Distribuidora Café & Más S.A.')
  assert.equal(invoice.supplierId, '3101234567')
  assert.equal(invoice.issuedOn, '2026-12-10')
  assert.deepEqual([invoice.currency, invoice.subtotal, invoice.tax, invoice.total], ['CRC', 50000, 6500, 56500])
  assert.equal(invoice.lines.length, 1)
  assert.equal(parseHaciendaXml('<Otro><Clave>1</Clave></Otro>'), null)
  assert.equal(parseHaciendaXml(XML.replace(KEY, '123')), null, 'clave que no es de Hacienda')
})

test('facturas: el XML se registra una vez y suma al crédito de IVA del contable', async () => {
  assert.equal((await api('POST', '/supplier-invoices/xml', 'agent', { xml: XML })).status, 403)
  assert.equal((await api('POST', '/supplier-invoices/xml', 'owner', { xml: 'no es xml' })).status, 400)
  assert.equal((await api('POST', '/supplier-invoices/xml', 'owner', { xml: '<FacturaElectronica></FacturaElectronica>' })).status, 422)
  const saved = await api('POST', '/supplier-invoices/xml', 'owner', { xml: XML })
  assert.equal(saved.status, 201, JSON.stringify(saved.body))
  assert.equal(saved.body.invoice.supplier, 'Distribuidora Café & Más S.A.')
  assert.equal((await api('POST', '/supplier-invoices/xml', 'owner', { xml: XML })).status, 409, 'la misma clave no se registra dos veces')

  const facturas = (await api('GET', '/agent-results/facturas', 'owner')).body
  assert.equal(metric(facturas, 'invoicesMonth'), 1)
  assert.equal(metric(facturas, 'taxCredit'), 6500)
  const contable = (await api('GET', '/agent-results/contable', 'owner')).body
  assert.equal(metric(contable, 'taxCredit'), 6500)
  assert.equal(contable.metrics[0].key, 'taxToPay')
})

test('inventario: lo que se agota pronto, con cuánto pedir, y el capital quieto', async () => {
  const { body } = await api('GET', '/agent-results/inventario', 'owner')
  assert.equal(body.metrics[0].key, 'atRisk')
  assert.ok(typeof metric(body, 'idleCapital') === 'number')
  for (const item of body.pending) {
    assert.equal(item.kind, 'restock')
    assert.ok(item.daysLeft <= 7)
  }
})

test('RR. HH.: aguinaldo por persona con su salario; el colaborador no ve salarios', async () => {
  const before = metric((await api('GET', '/agent-results/rrhh', 'owner')).body, 'missingSalary')!
  const service = await m.Staff.create({ tenantId, fullName: 'Ana Rojas', monthlySalary: '600000.00', hiredOn: '2020-03-01' })
  await m.Staff.create({ tenantId, fullName: 'Beto Solís' })
  const { body } = await api('GET', '/agent-results/rrhh', 'owner')
  assert.equal(metric(body, 'missingSalary'), before + 1, 'Beto no tiene salario')
  const ana = body.pending.find((p: { customerName: string }) => p.customerName === 'Ana Rojas')
  assert.equal(ana.kind, 'payroll')
  assert.ok(ana.amount > 0)
  assert.equal(body.pending.find((p: { customerName: string }) => p.customerName === 'Beto Solís').amount, null)
  assert.deepEqual((await api('GET', '/agent-results/rrhh', 'agent')).body, { metrics: [], pending: [] })
  await service.destroy()
})

test('atención: fuera de horario es antes de las 8, desde las 18 o domingo (hora de la empresa)', () => {
  assert.equal(outOfHours(new Date('2026-12-14T16:00:00Z'), 'America/Costa_Rica'), false, 'lunes 10:00')
  assert.equal(outOfHours(new Date('2026-12-15T01:00:00Z'), 'America/Costa_Rica'), true, 'lunes 19:00')
  assert.equal(outOfHours(new Date('2026-12-13T16:00:00Z'), 'America/Costa_Rica'), true, 'domingo')
})
