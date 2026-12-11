import { test, before, after, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { Sequelize } from 'sequelize'
import type { LlmClient, LlmResponse } from 'bva-agents'

process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS ??= '4'
process.env.AGENTS_LLM_API_KEY = ''
// Pasarela fija (el .env de cada computadora puede traer llaves de ONVO): estas pruebas usan la simulada,
// que solo se permite con NODE_ENV=test o development (en CI no hay .env que lo defina).
process.env.NODE_ENV = 'test'
process.env.PAYMENTS_PROVIDER = 'simulated'
for (const key of ['ONVO_SECRET_KEY', 'ONVO_PUBLISHABLE_KEY', 'ONVO_WEBHOOK_SECRET']) process.env[key] = ''

const { initModels } = await import('../src/models/index.js')
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')
const { signSessionToken } = await import('../src/utils/jwt.js')
const { setLlmClientForTests, syncAgentCatalog } = await import('../src/services/agentService.js')
const { ensureAgentProducts, amounts } = await import('../src/services/agentCatalog.js')
const { setPaymentGatewayForTests, simulatedGateway } = await import('../src/services/paymentGateway.js')
const { runBillingSweep, processGatewayEvent } = await import('../src/services/agentBilling.js')
const { addMonth } = await import('../src/services/agentQuota.js')
const { AGENT_TERMS_VERSION } = await import('../src/config/agentCatalog.js')
const { createEnrolledAdmin, fullAdminLogin } = await import('./support/superAdmin.js')

const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(sequelize)

const fakeLlm: LlmClient = {
  async chat(): Promise<LlmResponse> {
    const output = { esFactura: true, proveedor: { nombre: 'Sol', identificacion: null }, numero: '1', clave: null, fecha: '2026-11-20', moneda: 'CRC', lineas: [], subtotal: 100, impuesto: 13, total: 113, observaciones: '' }
    return {
      message: { content: null, tool_calls: [{ id: 'x', type: 'function', function: { name: 'entregar_resultado', arguments: JSON.stringify(output) } }] },
      usage: { promptTokens: 100, completionTokens: 50, cacheHitTokens: 60 },
    }
  },
}

let server: Server
let baseUrl = ''
const ADMIN = { email: 'admin@bva.cr', password: 'ClaveAdmin2026!' }
let adminSession = ''

async function sessionCookie(id: unknown, tenantId: unknown, role: string): Promise<string> {
  const session = await m.Session.start({ kind: 'user', subjectId: String(id), tenantId: String(tenantId), ip: '127.0.0.1', userAgent: 'test' })
  const token = signSessionToken({ subjectId: String(id), sessionId: session.id, kind: 'user', tenantId: String(tenantId), role }, session.expiresAt, config.jwt)
  return `${config.session.cookieName}=${token}`
}

async function api(method: string, path: string, { auth, body, cookie }: { auth?: string; body?: unknown; cookie?: string | null } = {}) {
  const response = await fetch(`${baseUrl}/api${path}`, {
    method,
    headers: { 'content-type': 'application/json', origin: config.corsOrigins[0], ...(auth ? { cookie: auth } : {}), ...(cookie ? { cookie } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await response.text()
  let parsed: any = null
  try {
    parsed = text ? JSON.parse(text) : null
  } catch {
    parsed = text
  }
  return { status: response.status, body: parsed, setCookie: response.headers.get('set-cookie'), cookies: response.headers.getSetCookie() }
}

/** Fecha `AAAA-MM-DD` a `days` días de hoy. */
const dayOffset = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10)

let n = 0
/** Empresa nueva con dueño, administrador y auditor. */
async function company(status: 'active' | 'trial' | 'suspended' = 'active') {
  n++
  const tenant = await m.Tenant.create({ slug: `empresa-${n}`, name: `Empresa ${n}`, status })
  // Como al registrarse: con su plan del mes vigente (y al día).
  await m.Subscription.create({ tenantId: tenant.id, plan: 'starter', status: 'active', price: '0.00', currentPeriodStart: dayOffset(-1), currentPeriodEnd: dayOffset(29) })
  const user = (email: string, role: string) =>
    m.User.createUser({ tenantId: tenant.id, email: `${email}${n}@e.cr`, password: 'ClaveSegura2026', fullName: 'Persona', role }, { rounds: 4 })
  const [owner, viewer] = [await user('duena', 'owner'), await user('auditor', 'viewer')]
  return {
    id: String(tenant.id),
    owner: await sessionCookie(owner.id, tenant.id, 'owner'),
    viewer: await sessionCookie(viewer.id, tenant.id, 'viewer'),
  }
}

const buy = (auth: string, body: Record<string, unknown>) =>
  api('POST', '/agent-store/orders', { auth, body: { termsAccepted: true, termsVersion: AGENT_TERMS_VERSION, ...body } })
const pay = (auth: string, orderId: string, outcome: 'paid' | 'failed' = 'paid') =>
  api('POST', `/agent-store/orders/${orderId}/simulate`, { auth, body: { outcome } })
const runInvoice = (auth: string) => api('POST', '/agents/invoices/run', { auth, body: { correo: 'Factura 001 de Distribuidora Sol, total 113' } })
const quotaOf = (tenantId: string, agentCode: string) => m.AgentQuota.findOne({ where: { tenantId, agentCode } })

before(async () => {
  await sequelize.sync({ force: true })
  await syncAgentCatalog()
  await ensureAgentProducts()
  await createEnrolledAdmin(m.SuperAdmin, { ...ADMIN, fullName: 'Super Admin' })
  server = createApp().listen(0)
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  const login = await fullAdminLogin(m.SuperAdmin, (path, o) => api('POST', path, { body: o.body, cookie: o.cookie }), ADMIN)
  assert.equal(login.status, 200)
  adminSession = login.cookies.find((c) => c.startsWith(`${config.session.cookieName}=`))!.split(';')[0]!
})

after(async () => {
  setPaymentGatewayForTests(undefined)
  server.close()
  await sequelize.close()
})

beforeEach(() => {
  setLlmClientForTests(fakeLlm)
  setPaymentGatewayForTests(simulatedGateway)
})

/* ───────────── Catálogo ───────────── */

test('el catálogo inicial se crea una vez y no pisa lo editado en /admin', async () => {
  const product = await m.AgentProduct.findOne({ where: { kind: 'agent', code: 'facturas' } })
  await product!.update({ price: '1.00' })
  assert.equal(await ensureAgentProducts(), 0)
  assert.equal(Number((await product!.reload()).price), 1)
  await product!.update({ price: '19900.00' })
  // Los internos de BVA no se venden.
  assert.equal(await m.AgentProduct.count({ where: { kind: 'agent', code: 'seguimiento' } }), 0)
})

test('los montos suman el IVA y se redondean a céntimos', () => {
  assert.deepEqual(amounts('14900', 1, 13), { subtotal: '14900.00', taxRate: '13.00', tax: '1937.00', total: '16837.00' })
  assert.deepEqual(amounts('2900', 3, 13), { subtotal: '8700.00', taxRate: '13.00', tax: '1131.00', total: '9831.00' })
})

test('la tienda muestra precios con IVA; el auditor la ve pero no compra', async () => {
  const c = await company()
  const store = await api('GET', '/agent-store', { auth: c.viewer })
  assert.equal(store.status, 200)
  assert.deepEqual(store.body.purchase, { enabled: true, provider: 'simulated', mode: 'test', providers: [{ name: 'simulated', mode: 'test' }], crcPerUsd: 510 })
  assert.equal(store.body.termsVersion, AGENT_TERMS_VERSION)
  const facturas = store.body.products.find((p: any) => p.kind === 'agent' && p.code === 'facturas')
  assert.equal(facturas.total, (Number(facturas.price) * 1.13).toFixed(2))
  assert.ok(store.body.products.some((p: any) => p.kind === 'pack'))
  assert.equal(store.body.trial.available, true)
  assert.equal((await buy(c.viewer, { kind: 'agent', code: 'facturas' })).status, 403)
  assert.equal((await api('GET', '/agent-store')).status, 401)
})

/* ───────────── Compra con la pasarela simulada ───────────── */

test('comprar: exige aceptar los términos vigentes y calcula el monto en el servidor', async () => {
  const c = await company()
  assert.equal((await api('POST', '/agent-store/orders', { auth: c.owner, body: { kind: 'agent', code: 'facturas', termsVersion: AGENT_TERMS_VERSION } })).status, 400)
  const outdated = await buy(c.owner, { kind: 'agent', code: 'facturas', termsVersion: 'vieja' })
  assert.equal(outdated.status, 409)
  assert.equal(outdated.body.code, 'terms_outdated')

  const made = await buy(c.owner, { kind: 'agent', code: 'facturas', total: '1.00' })
  assert.equal(made.status, 201)
  const product = await m.AgentProduct.findOne({ where: { kind: 'agent', code: 'facturas' } })
  assert.equal(made.body.order.total, amounts(product!.price).total)
  assert.equal(made.body.order.status, 'pending')
  assert.match(made.body.order.checkoutUrl, new RegExp(`/panel\\?tab=agentes&pago=${made.body.order.id}$`))
  // La misma compra abierta no se duplica.
  assert.equal((await buy(c.owner, { kind: 'agent', code: 'facturas' })).body.order.id, made.body.order.id)
  assert.equal((await buy(c.owner, { kind: 'agent', code: 'no_existe' })).status, 404)
})

test('el pago aprobado activa el agente con su cupo; el aviso repetido no cobra dos veces', async () => {
  const c = await company()
  const order = (await buy(c.owner, { kind: 'agent', code: 'facturas' })).body.order
  // Otra empresa no puede «pagar» una compra ajena.
  const other = await company()
  assert.equal((await pay(other.owner, order.id)).status, 404)
  // La redirección del navegador no activa nada: sin aviso, sigue sin licencia.
  assert.equal((await runInvoice(c.owner)).status, 402)

  const paid = await pay(c.owner, order.id)
  assert.equal(paid.status, 200)
  assert.equal(paid.body.order.status, 'paid')
  assert.equal(paid.body.order.checkoutUrl, null)
  await pay(c.owner, order.id) // mismo aviso otra vez
  assert.equal(await m.AgentPayment.count({ where: { tenantId: c.id } }), 1)
  assert.equal(await m.AgentSubscription.count({ where: { tenantId: c.id } }), 1)

  const store = (await api('GET', '/agent-store', { auth: c.owner })).body
  assert.equal(store.subscriptions[0].status, 'active')
  assert.deepEqual(store.licensed.map((l: any) => [l.code, l.source]), [['facturas', 'paid']])
  const quota = store.quotas.find((q: any) => q.agentCode === 'facturas')
  assert.equal(quota.usedRuns, 0)
  assert.ok(quota.includedRuns > 0)
  assert.equal((await runInvoice(c.owner)).status, 200)
  assert.equal((await quotaOf(c.id, 'facturas'))!.usedRuns, 1)
  // Ya lo tiene: no se vende otra vez.
  assert.equal((await buy(c.owner, { kind: 'agent', code: 'facturas' })).status, 409)
})

test('el pago rechazado no activa nada y libera la compra', async () => {
  const c = await company()
  const order = (await buy(c.owner, { kind: 'agent', code: 'redes' })).body.order
  assert.equal((await pay(c.owner, order.id, 'failed')).body.order.status, 'failed')
  assert.equal(await m.AgentLicense.count({ where: { tenantId: c.id } }), 0)
  const again = await buy(c.owner, { kind: 'agent', code: 'redes' })
  assert.notEqual(again.body.order.id, order.id)
})

test('un paquete activa todos sus agentes con el cupo de cada uno', async () => {
  const c = await company()
  const order = (await buy(c.owner, { kind: 'pack', code: 'comercio' })).body.order
  await pay(c.owner, order.id)
  const store = (await api('GET', '/agent-store', { auth: c.owner })).body
  assert.deepEqual(store.licensed.map((l: any) => l.code).sort(), ['cobros', 'contable', 'facturas', 'inventario'])
  assert.equal(store.quotas.length, 4)
})

test('un aviso desconocido o de otro modo se rechaza y queda registrado', async () => {
  const c = await company()
  const order = await m.AgentOrder.findByPk((await buy(c.owner, { kind: 'agent', code: 'rrhh' })).body.order.id)
  const base = { type: 'checkout.paid' as const, occurredAt: new Date(), paymentRef: 'p1' }
  assert.equal(await processGatewayEvent({ ...base, id: 'evt-x', mode: 'test', orderRef: 'no_existe' }, 'simulated'), 'rejected')
  assert.equal(await processGatewayEvent({ ...base, id: 'evt-y', mode: 'live', orderRef: order!.providerRef! }, 'simulated'), 'rejected')
  assert.equal((await order!.reload()).status, 'pending')
  assert.equal(await m.PaymentEvent.count({ where: { result: 'rejected' } }) >= 2, true)
})

test('pagar después de vencer no activa solo: queda en revisión', async () => {
  const c = await company()
  const order = await m.AgentOrder.findByPk((await buy(c.owner, { kind: 'agent', code: 'analista' })).body.order.id)
  await runBillingSweep(new Date(Date.now() + 2 * 86_400_000))
  assert.equal((await order!.reload()).status, 'expired')
  await pay(c.owner, String(order!.id))
  assert.equal((await order!.reload()).status, 'review')
  assert.equal(await m.AgentLicense.count({ where: { tenantId: c.id } }), 0)
})

/* ───────────── Cupo ───────────── */

test('al agotar el cupo responde 402 quota_exhausted y las ejecuciones extra lo amplían', async () => {
  const c = await company()
  await pay(c.owner, (await buy(c.owner, { kind: 'agent', code: 'facturas' })).body.order.id)
  await (await quotaOf(c.id, 'facturas'))!.update({ includedRuns: 1 })
  assert.equal((await runInvoice(c.owner)).status, 200)
  const blocked = await runInvoice(c.owner)
  assert.equal(blocked.status, 402)
  assert.equal(blocked.body.code, 'quota_exhausted')

  assert.equal((await buy(c.owner, { kind: 'extra_runs', code: 'extra100', agentCode: 'facturas', quantity: 11 })).status, 400)
  const extra = (await buy(c.owner, { kind: 'extra_runs', code: 'extra100', agentCode: 'facturas', quantity: 2 })).body.order
  assert.equal(extra.extraRuns, 200)
  await pay(c.owner, extra.id)
  assert.equal((await runInvoice(c.owner)).status, 200)
  const quota = await quotaOf(c.id, 'facturas')
  assert.equal(quota!.usedRuns, 1)
  assert.equal(quota!.extraRuns, 199)
  // Extras solo para un agente con licencia.
  assert.equal((await buy(c.owner, { kind: 'extra_runs', code: 'extra100', agentCode: 'redes' })).status, 409)
})

test('si la IA no está configurada, la ejecución reservada se devuelve', async () => {
  const c = await company()
  await pay(c.owner, (await buy(c.owner, { kind: 'agent', code: 'facturas' })).body.order.id)
  setLlmClientForTests(null)
  assert.equal((await runInvoice(c.owner)).status, 503)
  assert.equal((await quotaOf(c.id, 'facturas'))!.usedRuns, 0)
})

test('una licencia manual de antes recibe el cupo del catálogo', async () => {
  const c = await company()
  const agent = await m.Agent.findOne({ where: { code: 'facturas' } })
  await m.AgentLicense.create({ tenantId: c.id, agentId: agent!.id, activeFrom: new Date(Date.now() - 1000) })
  assert.equal((await runInvoice(c.owner)).status, 200)
  const quota = await quotaOf(c.id, 'facturas')
  const product = await m.AgentProduct.findOne({ where: { kind: 'agent', code: 'facturas' } })
  assert.equal(quota!.includedRuns, product!.includedRuns)
  assert.equal(quota!.usedRuns, 1)
})

/* ───────────── Prueba gratuita ───────────── */

test('prueba gratuita: una por empresa, con días y ejecuciones limitados', async () => {
  const c = await company('trial')
  const started = await api('POST', '/agent-store/trial', { auth: c.owner, body: { agentCode: 'facturas' } })
  assert.equal(started.status, 201)
  assert.equal(started.body.trial.runs, config.payments.trialRuns)
  const again = await api('POST', '/agent-store/trial', { auth: c.owner, body: { agentCode: 'redes' } })
  assert.equal(again.status, 409)
  assert.equal(again.body.code, 'trial_used')
  assert.equal((await runInvoice(c.owner)).status, 200)
  // Sin extras en la prueba.
  assert.equal((await buy(c.owner, { kind: 'extra_runs', code: 'extra100', agentCode: 'facturas' })).status, 409)
  // Al contratarlo, la licencia de prueba termina y queda la pagada.
  await pay(c.owner, (await buy(c.owner, { kind: 'agent', code: 'facturas' })).body.order.id)
  const store = (await api('GET', '/agent-store', { auth: c.owner })).body
  assert.deepEqual(store.licensed, [{ code: 'facturas', name: store.licensed[0].name, source: 'paid' }])
  assert.equal(store.trial.available, false)
})

test('una empresa suspendida no compra ni prueba', async () => {
  const c = await company('suspended')
  // Su sesión ya no vale: ni siquiera llega a la tienda.
  assert.equal((await api('POST', '/agent-store/trial', { auth: c.owner, body: { agentCode: 'facturas' } })).status, 401)
  assert.equal(await m.AgentTrial.count({ where: { tenantId: c.id } }), 0)
})

/* ───────────── Renovación, gracia, pausa y cancelación ───────────── */

test('plan sin pagar: 5 días de gracia sin contratar nada; después se apaga la página', async () => {
  const c = await company()
  const slug = (await m.Tenant.findByPk(c.id))!.slug
  assert.equal((await api('GET', `/tenants/${slug}/site`)).status, 200)

  // Venció hace 2 días: sigue en gracia. Trabaja y su página se ve, pero no compra.
  await m.Subscription.update({ currentPeriodEnd: dayOffset(-2) }, { where: { tenantId: c.id } })
  const blocked = await buy(c.owner, { kind: 'agent', code: 'facturas' })
  assert.equal(blocked.status, 402)
  assert.equal(blocked.body.code, 'payment_pending')
  assert.equal((await api('GET', `/tenants/${slug}/site`)).status, 200)

  // Pasaron los 5 días de gracia: la página se apaga.
  await m.Subscription.update({ currentPeriodEnd: dayOffset(-7) }, { where: { tenantId: c.id } })
  assert.equal((await api('GET', `/tenants/${slug}/site`)).status, 404)

  // Al pagar (periodo nuevo) vuelve todo.
  await m.Subscription.update({ currentPeriodEnd: dayOffset(30) }, { where: { tenantId: c.id } })
  assert.equal((await api('GET', `/tenants/${slug}/site`)).status, 200)
  assert.equal((await buy(c.owner, { kind: 'agent', code: 'facturas' })).status, 201)
})

test('cobro fallido: días de gracia, después pausa, y al pagar vuelve', async () => {
  const c = await company()
  await pay(c.owner, (await buy(c.owner, { kind: 'agent', code: 'facturas' })).body.order.id)
  const sub = await m.AgentSubscription.findOne({ where: { tenantId: c.id } })
  const failed = await api('POST', `/admin/agent-sales/subscriptions/${sub!.id}/simulate`, { auth: adminSession, body: { outcome: 'failed' } })
  assert.equal(failed.body.subscription.status, 'grace')
  assert.equal((await runInvoice(c.owner)).status, 200) // en gracia sigue funcionando
  // …pero no contrata nada nuevo hasta pagar.
  const blocked = await buy(c.owner, { kind: 'agent', code: 'contable' })
  assert.equal(blocked.status, 402)
  assert.equal(blocked.body.code, 'payment_pending')
  assert.equal((await api('POST', '/agent-store/trial', { auth: c.owner, body: { agentCode: 'citas' } })).status, 402)

  await runBillingSweep(new Date(Date.now() + (config.payments.graceDays + 1) * 86_400_000))
  assert.equal((await sub!.reload()).status, 'paused')
  assert.equal((await runInvoice(c.owner)).status, 402)

  const renewed = await api('POST', `/admin/agent-sales/subscriptions/${sub!.id}/simulate`, { auth: adminSession, body: { outcome: 'paid' } })
  assert.equal(renewed.body.subscription.status, 'active')
  assert.equal((await runInvoice(c.owner)).status, 200)
  assert.equal(await m.AgentPayment.count({ where: { subscriptionId: sub!.id } }), 2)
})

test('cancelar deja el agente hasta fin de periodo; se puede deshacer; después se cierra', async () => {
  const c = await company()
  await pay(c.owner, (await buy(c.owner, { kind: 'agent', code: 'facturas' })).body.order.id)
  const sub = await m.AgentSubscription.findOne({ where: { tenantId: c.id } })
  const cancelled = await api('POST', `/agent-store/subscriptions/${sub!.id}/cancel`, { auth: c.owner })
  assert.equal(cancelled.body.subscription.cancelAtPeriodEnd, true)
  assert.equal((await api('POST', `/agent-store/subscriptions/${sub!.id}/resume`, { auth: c.owner })).body.subscription.cancelAtPeriodEnd, false)
  await api('POST', `/agent-store/subscriptions/${sub!.id}/cancel`, { auth: c.owner })
  assert.equal((await runInvoice(c.owner)).status, 200)

  await runBillingSweep(addMonth(new Date(), 1))
  assert.equal((await sub!.reload()).status, 'cancelled')
  // La licencia termina justo al fin del periodo pagado.
  const license = await m.AgentLicense.findOne({ where: { subscriptionId: sub!.id } })
  assert.equal(license!.activeUntil!.getTime(), sub!.currentPeriodEnd.getTime())
  // Otra empresa no cancela la suscripción ajena.
  const other = await company()
  assert.equal((await api('POST', `/agent-store/subscriptions/${sub!.id}/cancel`, { auth: other.owner })).status, 404)
})

test('con la pasarela simulada, el barrido renueva al fin del periodo y reinicia el cupo', async () => {
  const c = await company()
  await pay(c.owner, (await buy(c.owner, { kind: 'agent', code: 'facturas' })).body.order.id)
  await runInvoice(c.owner)
  const sub = await m.AgentSubscription.findOne({ where: { tenantId: c.id } })
  const end = sub!.currentPeriodEnd
  const result = await runBillingSweep(end)
  assert.ok(result.renewed >= 1)
  await sub!.reload()
  assert.equal(sub!.currentPeriodStart.getTime(), end.getTime())
  assert.equal((await quotaOf(c.id, 'facturas'))!.usedRuns, 0)
  assert.equal(await m.AgentPayment.count({ where: { subscriptionId: sub!.id } }), 2)
})

/* ───────────── Sin pasarela y webhook ───────────── */

test('sin pasarela la compra responde 503 gateway_disabled y la tienda lo indica', async () => {
  setPaymentGatewayForTests(null)
  const c = await company()
  const res = await buy(c.owner, { kind: 'agent', code: 'facturas' })
  assert.equal(res.status, 503)
  assert.equal(res.body.code, 'gateway_disabled')
  assert.equal((await api('GET', '/agent-store', { auth: c.owner })).body.purchase.enabled, false)
})

test('sin ONVO configurado el webhook responde 503 (ONVO reintenta); otro proveedor no existe', async () => {
  const res = await fetch(`${baseUrl}/api/webhooks/payments/onvo`, { method: 'POST', body: '{}' })
  assert.equal(res.status, 503)
  assert.equal((await fetch(`${baseUrl}/api/webhooks/payments/otro`, { method: 'POST', body: '{}' })).status, 404)
})

/* ───────────── Super administrador ───────────── */

test('admin: cifras, precios editables, pausar y regalar un agente', async () => {
  const c = await company()
  await pay(c.owner, (await buy(c.owner, { kind: 'agent', code: 'facturas' })).body.order.id)
  await runInvoice(c.owner)

  assert.equal((await api('GET', '/admin/agent-sales', { auth: c.owner })).status, 403)
  const sales = await api('GET', '/admin/agent-sales', { auth: adminSession })
  assert.equal(sales.status, 200)
  assert.ok(sales.body.summary.activeSubscriptions >= 1)
  assert.ok(Number(sales.body.summary.revenueThisMonth) > 0)
  assert.ok(Number(sales.body.summary.aiCostThisMonth) > 0)
  assert.ok(sales.body.subscriptions.some((s: any) => s.tenantName === `Empresa ${n}`))

  const product = sales.body.products.find((p: any) => p.kind === 'agent' && p.code === 'rrhh')
  assert.equal((await api('PUT', `/admin/agent-sales/products/${product.id}`, { auth: adminSession, body: { price: -1 } })).status, 400)
  const edited = await api('PUT', `/admin/agent-sales/products/${product.id}`, { auth: adminSession, body: { price: 9900, includedRuns: 80, isActive: false } })
  assert.equal(edited.body.product.price, '9900.00')
  assert.equal(edited.body.product.isActive, false)
  assert.equal((await buy(c.owner, { kind: 'agent', code: 'rrhh' })).status, 404)

  const sub = sales.body.subscriptions.find((s: any) => s.tenantId === c.id)
  assert.equal((await api('POST', `/admin/agent-sales/subscriptions/${sub.id}/pause`, { auth: adminSession })).body.subscription.status, 'paused')
  assert.equal((await runInvoice(c.owner)).status, 402)
  assert.equal((await api('POST', `/admin/agent-sales/subscriptions/${sub.id}/resume`, { auth: adminSession })).body.subscription.status, 'active')

  const gift = await api('POST', '/admin/agent-sales/courtesy', { auth: adminSession, body: { tenantId: c.id, agentCode: 'redes', months: 2, runs: 30 } })
  assert.equal(gift.status, 201)
  assert.equal((await quotaOf(c.id, 'redes'))!.includedRuns, 30)
  assert.equal((await api('POST', '/admin/agent-sales/courtesy', { auth: adminSession, body: { tenantId: c.id, agentCode: 'redes', months: 2 } })).status, 409)
  assert.ok(await m.AuditLog.count({ where: { action: 'agents.courtesy.grant' } }))
})

/* ───────────── Estado de cuenta ───────────── */

test('estado de cuenta: plan y agentes juntos, solo de su empresa y no para el auditor', async () => {
  const c = await company()
  await m.Subscription.update({ price: '22500.00' }, { where: { tenantId: c.id } })
  const order = (await buy(c.owner, { kind: 'agent', code: 'facturas' })).body.order
  await pay(c.owner, order.id)

  const res = await api('GET', '/billing/statement', { auth: c.owner })
  assert.equal(res.status, 200)
  const s = res.body
  assert.equal(s.standing, 'al_dia')
  assert.deepEqual(s.lines.map((l: any) => l.concept), ['plan', 'agent'])
  assert.equal(s.totals.plan, 22500)
  assert.equal(s.totals.agents, Number(order.total))
  assert.equal(s.totals.monthly, 22500 + Number(order.total))
  assert.ok(s.nextCharge)
  assert.deepEqual(s.payments.map((p: any) => p.concept), ['agent'])
  // Nada de la pasarela sale de la API.
  assert.equal(JSON.stringify(s).includes('providerRef'), false)

  assert.equal((await api('GET', '/billing/statement', { auth: c.viewer })).status, 403)
  const other = await company()
  const mine = (await api('GET', '/billing/statement', { auth: other.owner })).body
  assert.deepEqual(mine.lines.map((l: any) => l.concept), ['plan'])
  assert.equal(mine.payments.length, 0)

  const dashboard = (await api('GET', '/admin/dashboard', { auth: adminSession })).body
  assert.ok(dashboard.agentBilling.monthlyRecurring >= Number(order.total))
  assert.ok(dashboard.agentBilling.active >= 1)
  assert.ok(dashboard.planStanding.upToDate >= 2)
})

test('estado de cuenta: un plan anual se reparte en 12 y el cálculo es puro', async () => {
  const { buildStatement } = await import('../src/services/billingStatement.js')
  const s = buildStatement({
    standing: 'gracia',
    plan: { id: '1', plan: 'growth', status: 'active', billingCycle: 'yearly', price: '120000.00', currentPeriodEnd: '2027-01-10' } as any,
    agents: [{ id: '2', kind: 'agent', productCode: 'facturas', agentCodes: ['facturas'], total: '11300.00', status: 'active', currentPeriodEnd: new Date('2026-12-20T00:00:00Z'), cancelAtPeriodEnd: true } as any],
    products: new Map([['facturas', 'Agente de facturas']]),
    planPayments: [{ id: '3', amount: '120000.00', status: 'paid', paidOn: '2026-01-10' } as any],
    agentPayments: [{ id: '4', total: '11300.00', status: 'paid', paidAt: new Date('2026-11-20T10:00:00Z') } as any],
  })
  assert.equal(s.totals.plan, 10000)
  assert.equal(s.totals.monthly, 21300)
  assert.equal(s.lines[1]!.label, 'Agente de facturas')
  // El agente se cancela al fin del periodo: el próximo cobro es el del plan.
  assert.equal(s.nextCharge, '2027-01-10')
  assert.deepEqual(s.payments.map((p) => p.date), ['2026-11-20', '2026-01-10'])
})
