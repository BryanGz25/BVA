import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { Sequelize } from 'sequelize'

// Solo PayPal (sandbox, datos falsos): ONVO queda sin llaves. Se fija antes de cargar la configuración.
process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS ??= '4'
process.env.PAYMENTS_PROVIDER = 'onvo'
process.env.ONVO_SECRET_KEY = ''
process.env.ONVO_PUBLISHABLE_KEY = ''
process.env.ONVO_WEBHOOK_SECRET = ''
process.env.PAYPAL_CLIENT_ID = 'cliente-sandbox'
process.env.PAYPAL_CLIENT_SECRET = 'secreto-sandbox'
process.env.PAYPAL_WEBHOOK_ID = 'WH-BVA'
process.env.PAYPAL_MODE = 'sandbox'
process.env.AGENTS_CRC_PER_USD = '500'

const { initModels } = await import('../src/models/index.js')
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')
const { parsePayments } = await import('../src/config/payments.js')
const { signSessionToken } = await import('../src/utils/jwt.js')
const { syncAgentCatalog } = await import('../src/services/agentService.js')
const { ensureAgentProducts } = await import('../src/services/agentCatalog.js')
const { setPaypalFetchForTests, toUsd, parsePaypalNotice } = await import('../src/services/paypal.js')
const { addCycle } = await import('../src/services/billingService.js')
const { AGENT_TERMS_VERSION } = await import('../src/config/agentCatalog.js')

const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(sequelize)
const SANDBOX = 'https://api-m.sandbox.paypal.com'

/* ───────────── PayPal simulada: guarda cada petición y responde como la documentación ───────────── */

type Call = { method: string; path: string; body: any; auth: string | null; requestId: string | null }
type FakeOrder = { id: string; status: string; custom_id: string; amount: { value: string; currency_code: string }; captures: any[] }
type FakeSub = { id: string; status: string; plan_id: string; custom_id: string; transactions: { id: string; status: string; time: string }[] }
const calls: Call[] = []
const orders = new Map<string, FakeOrder>()
const byRequestId = new Map<string, string>()
const subs = new Map<string, FakeSub>()
let counter = 0

const fakeFetch = (async (url: string | URL, init?: RequestInit) => {
  const path = String(url).replace(SANDBOX, '')
  const raw = init?.body ? String(init.body) : ''
  const body = raw && raw.startsWith('{') ? JSON.parse(raw) : raw
  const headers = new Headers(init?.headers)
  const method = init?.method ?? 'GET'
  calls.push({ method, path, body, auth: headers.get('authorization'), requestId: headers.get('paypal-request-id') })
  const reply = (data: unknown, status = 200) => new Response(data === null ? null : JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } })
  const orderView = (o: FakeOrder) => ({
    id: o.id,
    status: o.status,
    links: [{ rel: 'payer-action', href: `https://www.sandbox.paypal.com/checkoutnow?token=${o.id}` }],
    purchase_units: [{ custom_id: o.custom_id, amount: o.amount, payments: { captures: o.captures } }],
  })

  if (path === '/v1/oauth2/token') return reply({ access_token: 'token-sandbox', expires_in: 32400 })
  if (path === '/v1/notifications/verify-webhook-signature') {
    const ok = body.transmission_sig === 'firma-buena' && body.webhook_id === 'WH-BVA' && typeof body.webhook_event?.id === 'string'
    return reply({ verification_status: ok ? 'SUCCESS' : 'FAILURE' })
  }
  if (path === '/v1/catalogs/products') return reply({ id: `PROD-${++counter}` })
  if (path === '/v1/billing/plans') return reply({ id: `P-${++counter}` })
  if (path === '/v1/billing/subscriptions' && method === 'POST') {
    const id = `I-${++counter}`
    subs.set(id, { id, status: 'APPROVAL_PENDING', plan_id: body.plan_id, custom_id: body.custom_id, transactions: [] })
    return reply({ id, status: 'APPROVAL_PENDING', links: [{ rel: 'approve', href: `https://www.sandbox.paypal.com/webapps/billing/subscriptions?ba_token=BA-${id}` }] }, 201)
  }
  const subMatch = /^\/v1\/billing\/subscriptions\/([^/?]+)(\/[a-z]+)?/.exec(path)
  if (subMatch) {
    const sub = subs.get(decodeURIComponent(subMatch[1]!))
    if (!sub) return reply({ name: 'RESOURCE_NOT_FOUND' }, 404)
    if (subMatch[2] === '/transactions') return reply({ transactions: sub.transactions })
    if (subMatch[2] === '/suspend') { sub.status = 'SUSPENDED'; return reply(null, 204) }
    if (subMatch[2] === '/activate') { sub.status = 'ACTIVE'; return reply(null, 204) }
    return reply({ id: sub.id, status: sub.status, plan_id: sub.plan_id })
  }
  if (path === '/v2/checkout/orders' && method === 'POST') {
    const known = byRequestId.get(headers.get('paypal-request-id') ?? '')
    if (known) return reply(orderView(orders.get(known)!), 200)
    const unit = body.purchase_units[0]
    const order: FakeOrder = { id: `ORDER${String(++counter).padStart(12, "0")}`, status: 'PAYER_ACTION_REQUIRED', custom_id: unit.custom_id, amount: unit.amount, captures: [] }
    orders.set(order.id, order)
    byRequestId.set(headers.get('paypal-request-id') ?? '', order.id)
    return reply(orderView(order), 201)
  }
  const orderMatch = /^\/v2\/checkout\/orders\/([^/]+)(\/capture)?$/.exec(path)
  if (orderMatch) {
    const order = orders.get(decodeURIComponent(orderMatch[1]!))
    if (!order) return reply({ name: 'RESOURCE_NOT_FOUND' }, 404)
    if (orderMatch[2]) {
      if (order.status === 'APPROVED') {
        order.status = 'COMPLETED'
        order.captures = [{ id: `CAP${++counter}`, status: 'COMPLETED', custom_id: order.custom_id, amount: order.amount, create_time: new Date().toISOString() }]
      }
      if (order.status !== 'COMPLETED') return reply({ name: 'UNPROCESSABLE_ENTITY' }, 422)
    }
    return reply(orderView(order))
  }
  return reply({ name: 'NOT_FOUND' }, 404)
}) as typeof fetch

/** El cliente aprueba en PayPal: la orden queda aprobada o la suscripción activa con su primer cobro. */
const approveOrder = (id: string) => { orders.get(id)!.status = 'APPROVED' }
function chargeSubscription(id: string, saleId: string) {
  const sub = subs.get(id)!
  sub.status = 'ACTIVE'
  sub.transactions.push({ id: saleId, status: 'COMPLETED', time: new Date().toISOString() })
}

/* ───────────── Servidor y datos ───────────── */

let server: Server
let baseUrl = ''
let owner = ''
let otherOwner = ''
let tenantId = ''
let planId = ''
const day = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString().slice(0, 10)

async function sessionFor(slug: string, email: string, periodEnd: string) {
  const tenant = await m.Tenant.create({ slug, name: `Empresa ${slug}`, status: 'active' })
  const id = String(tenant.id)
  const plan = await m.Subscription.create({ tenantId: id, plan: 'growth', status: 'active', price: '25000.00', currentPeriodStart: day(-27), currentPeriodEnd: periodEnd })
  const user = await m.User.createUser({ tenantId: id, email, password: 'ClaveSegura2026', fullName: 'Dueña', role: 'owner' }, { rounds: 4 })
  const session = await m.Session.start({ kind: 'user', subjectId: String(user.id), tenantId: id, ip: '127.0.0.1', userAgent: 'test' })
  const cookie = `${config.session.cookieName}=${signSessionToken({ subjectId: String(user.id), sessionId: session.id, kind: 'user', tenantId: id, role: 'owner' }, session.expiresAt, config.jwt)}`
  return { id, cookie, planId: String(plan.id) }
}

async function api(method: string, path: string, body?: unknown, cookie = owner) {
  const response = await fetch(`${baseUrl}/api${path}`, {
    method,
    headers: { 'content-type': 'application/json', origin: config.corsOrigins[0], cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return { status: response.status, body: (await response.json()) as any }
}

let eventCount = 0
const notice = (event_type: string, resource: Record<string, unknown>) => ({
  id: `WH-${++eventCount}`, event_version: '1.0', create_time: new Date().toISOString(), resource_type: 'x', event_type, resource,
})
async function deliver(event: Record<string, unknown>, signature = 'firma-buena', provider = 'paypal') {
  const response = await fetch(`${baseUrl}/api/webhooks/payments/${provider}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'paypal-auth-algo': 'SHA256withRSA',
      'paypal-cert-url': `${SANDBOX}/v1/notifications/certs/CERT-1`,
      'paypal-transmission-id': `tx-${eventCount}`,
      'paypal-transmission-sig': signature,
      'paypal-transmission-time': new Date().toISOString(),
    },
    body: JSON.stringify(event),
  })
  return { status: response.status, body: (await response.json()) as any }
}

before(async () => {
  setPaypalFetchForTests(fakeFetch)
  await sequelize.sync({ force: true })
  await syncAgentCatalog()
  await ensureAgentProducts()
  const main = await sessionFor('empresa-paypal', 'duena@paypal.cr', day(3))
  tenantId = main.id
  owner = main.cookie
  planId = main.planId
  otherOwner = (await sessionFor('otra-paypal', 'duena@otra.cr', day(2))).cookie
  server = createApp().listen(0)
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

after(async () => {
  setPaypalFetchForTests(undefined)
  server.close()
  await sequelize.close()
})

/* ───────────── Configuración y montos ───────────── */

test('PayPal se activa con sus tres datos, exige live en producción y cobra en dólares al tipo de cambio', () => {
  assert.equal(parsePayments({}).paypal, null)
  assert.throws(() => parsePayments({ PAYPAL_CLIENT_ID: 'a' }), /van juntas|juntos/)
  assert.throws(() => parsePayments({ PAYPAL_CLIENT_ID: 'a', PAYPAL_CLIENT_SECRET: 'b', PAYPAL_WEBHOOK_ID: 'c', PAYPAL_MODE: 'otro' }), /sandbox o live/)
  assert.throws(() => parsePayments({ NODE_ENV: 'production', PAYPAL_CLIENT_ID: 'a', PAYPAL_CLIENT_SECRET: 'b', PAYPAL_WEBHOOK_ID: 'c' }), /PAYPAL_MODE=live/)
  const live = parsePayments({ NODE_ENV: 'production', PAYPAL_CLIENT_ID: 'a', PAYPAL_CLIENT_SECRET: 'b', PAYPAL_WEBHOOK_ID: 'c', PAYPAL_MODE: 'live' }).paypal
  assert.equal(live?.apiUrl, 'https://api-m.paypal.com')
  assert.equal(config.payments.paypal?.apiUrl, SANDBOX)
  assert.equal(toUsd('11300.00', 500), '22.60')
  assert.equal(toUsd('1', 500), '0.01')
})

test('cada aviso de PayPal se traduce al de BVA', () => {
  const parse = (e: Record<string, unknown>) => parsePaypalNotice(Buffer.from(JSON.stringify(e)), 'test')
  assert.equal(parse(notice('CHECKOUT.ORDER.APPROVED', { id: 'ORD1' }))?.kind, 'approved')
  assert.equal(parse(notice('PAYMENT.SALE.COMPLETED', { id: 'S1', billing_agreement_id: 'I-1' }))?.kind, 'sale')
  const refund = parse(notice('PAYMENT.CAPTURE.REFUNDED', { id: 'R1', links: [{ rel: 'up', href: `${SANDBOX}/v2/payments/captures/CAP9` }] }))
  assert.equal(refund?.kind === 'reversal' && refund.paymentRef, 'CAP9')
  const failed = parse(notice('BILLING.SUBSCRIPTION.PAYMENT.FAILED', { id: 'I-1' }))
  assert.equal(failed?.kind === 'event' && failed.event.type, 'renewal.failed')
  const cancelled = parse(notice('BILLING.SUBSCRIPTION.CANCELLED', { id: 'I-1' }))
  assert.equal(cancelled?.kind === 'event' && cancelled.event.type, 'subscription.ending')
  assert.equal(parse(notice('BILLING.SUBSCRIPTION.SUSPENDED', { id: 'I-1' })), null)
  assert.throws(() => parsePaypalNotice(Buffer.from('no es json'), 'test'), /Aviso no válido/)
  assert.throws(() => parse({ id: 'WH', event_type: 'X', create_time: 'ayer', resource: {} }), /Aviso no válido/)
})

/* ───────────── Agentes ───────────── */

let subscriptionRef = ''

test('la tienda ofrece PayPal; un agente crea el plan en dólares una sola vez y manda a aprobar la suscripción', async () => {
  const store = await api('GET', '/agent-store')
  assert.deepEqual(store.body.purchase.providers, [{ name: 'paypal', mode: 'test' }])
  assert.equal(store.body.purchase.crcPerUsd, 500)

  calls.length = 0
  const res = await api('POST', '/agent-store/orders', { kind: 'agent', code: 'facturas', provider: 'paypal', termsAccepted: true, termsVersion: AGENT_TERMS_VERSION })
  assert.equal(res.status, 201)
  assert.equal(res.body.order.provider, 'paypal')
  assert.deepEqual(res.body.order.charge, { amount: toUsd(res.body.order.total), currency: 'USD' })
  assert.match(res.body.order.checkoutUrl, /^https:\/\/www\.sandbox\.paypal\.com\/webapps\/billing\/subscriptions\?ba_token=/)
  assert.deepEqual(calls.map((c) => `${c.method} ${c.path}`), ['POST /v1/oauth2/token', 'POST /v1/catalogs/products', 'POST /v1/billing/plans', 'POST /v1/billing/subscriptions'])
  assert.ok(calls.slice(1).every((c) => c.auth === 'Bearer token-sandbox'))
  const plan = calls[2]!.body
  assert.deepEqual(plan.billing_cycles[0].pricing_scheme.fixed_price, { value: toUsd(res.body.order.total), currency_code: 'USD' })
  assert.deepEqual(plan.billing_cycles[0].frequency, { interval_unit: 'MONTH', interval_count: 1 })
  const sub = calls[3]!.body
  assert.equal(sub.custom_id, `agent:${res.body.order.id}`)
  assert.match(sub.application_context.return_url, new RegExp(`[?&]pago=${res.body.order.id}`))
  subscriptionRef = (await m.AgentOrder.findByPk(res.body.order.id))!.providerRef!

  // Una pasarela que no está configurada no se puede elegir.
  const onvo = await api('POST', '/agent-store/orders', { kind: 'agent', code: 'redes', provider: 'onvo', termsAccepted: true, termsVersion: AGENT_TERMS_VERSION })
  assert.equal(onvo.status, 409)
  assert.equal((await api('POST', '/agent-store/orders', { kind: 'agent', code: 'redes', provider: 'bitcoin', termsAccepted: true, termsVersion: AGENT_TERMS_VERSION })).status, 400)
})

test('volver de PayPal activa el agente solo si PayPal confirma el cobro; el aviso repetido no duplica', async () => {
  const order = await m.AgentOrder.findOne({ where: { providerRef: subscriptionRef } })
  // Volvió sin aprobar: nada cambia.
  const early = await api('POST', `/agent-store/orders/${order!.id}/confirm`)
  assert.equal(early.body.order.status, 'pending')

  chargeSubscription(subscriptionRef, 'SALE-1')
  const done = await api('POST', `/agent-store/orders/${order!.id}/confirm`)
  assert.equal(done.body.order.status, 'paid')
  const sub = await m.AgentSubscription.findOne({ where: { orderId: order!.id } })
  assert.equal(sub?.provider, 'paypal')
  assert.equal(sub?.providerRef, subscriptionRef)
  assert.equal(await m.AgentPayment.count({ where: { provider: 'paypal', providerPaymentRef: 'SALE-1' } }), 1)

  // El aviso del mismo primer cobro llega después: no hace nada.
  const repeated = await deliver(notice('PAYMENT.SALE.COMPLETED', { id: 'SALE-1', billing_agreement_id: subscriptionRef, state: 'completed' }))
  assert.deepEqual(repeated, { status: 200, body: { received: true, result: 'ignored' } })

  // Otra empresa no puede confirmar esa compra.
  assert.equal((await api('POST', `/agent-store/orders/${order!.id}/confirm`, {}, otherOwner)).status, 404)
})

test('el aviso firmado renueva el mes; la firma falsa y otra pasarela no hacen nada', async () => {
  const sub = (await m.AgentSubscription.findOne({ where: { providerRef: subscriptionRef } }))!
  const end = sub.currentPeriodEnd.getTime()
  const renewal = notice('PAYMENT.SALE.COMPLETED', { id: 'SALE-2', billing_agreement_id: subscriptionRef })
  assert.equal((await deliver(renewal, 'firma-falsa')).status, 401)
  assert.equal((await deliver(renewal, 'firma-buena', 'stripe')).status, 404)
  assert.equal((await deliver(renewal)).body.result, 'processed')
  await sub.reload()
  assert.equal(sub.currentPeriodStart.getTime(), end)
  assert.equal(await m.AgentPayment.count({ where: { provider: 'paypal' } }), 2)
})

test('cancelar la renovación suspende el cobro en PayPal y seguir la reactiva; cancelar desde PayPal respeta el mes pagado', async () => {
  const sub = (await m.AgentSubscription.findOne({ where: { providerRef: subscriptionRef } }))!
  calls.length = 0
  assert.equal((await api('POST', `/agent-store/subscriptions/${sub.id}/cancel`)).status, 200)
  assert.equal(subs.get(subscriptionRef)!.status, 'SUSPENDED')
  assert.equal((await api('POST', `/agent-store/subscriptions/${sub.id}/resume`)).status, 200)
  assert.equal(subs.get(subscriptionRef)!.status, 'ACTIVE')
  assert.ok(calls.some((c) => c.path.endsWith('/suspend')) && calls.some((c) => c.path.endsWith('/activate')))

  assert.equal((await deliver(notice('BILLING.SUBSCRIPTION.CANCELLED', { id: subscriptionRef }))).body.result, 'processed')
  await sub.reload()
  assert.equal(sub.status, 'active')
  assert.equal(sub.cancelAtPeriodEnd, true)
})

test('las ejecuciones extra se pagan con una orden única que el servidor captura al aprobarse', async () => {
  const res = await api('POST', '/agent-store/orders', { kind: 'extra_runs', code: 'extra100', agentCode: 'facturas', quantity: 2, provider: 'paypal', termsAccepted: true, termsVersion: AGENT_TERMS_VERSION })
  assert.equal(res.status, 201, JSON.stringify(res.body))
  assert.match(res.body.order.checkoutUrl, /checkoutnow\?token=ORDER/)
  const order = (await m.AgentOrder.findByPk(res.body.order.id))!
  const paypalOrder = orders.get(order.providerRef!)!
  assert.equal(paypalOrder.amount.value, toUsd(order.total))
  assert.equal(paypalOrder.custom_id, `agent:${order.id}`)
  const before = (await m.AgentQuota.findOne({ where: { tenantId, agentCode: 'facturas' } }))!.extraRuns

  approveOrder(order.providerRef!)
  assert.equal((await deliver(notice('CHECKOUT.ORDER.APPROVED', { id: order.providerRef }))).body.result, 'processed')
  await order.reload()
  assert.equal(order.status, 'paid')
  assert.equal((await m.AgentQuota.findOne({ where: { tenantId, agentCode: 'facturas' } }))!.extraRuns, before + order.extraRuns)

  // El aviso de la captura y el regreso del cliente llegan después: no suman otra vez.
  const capture = paypalOrder.captures[0]
  const again = await deliver(notice('PAYMENT.CAPTURE.COMPLETED', { ...capture, supplementary_data: { related_ids: { order_id: order.providerRef } } }))
  assert.equal(again.body.result, 'ignored')
  assert.equal((await api('POST', `/agent-store/orders/${order.id}/confirm`)).body.order.status, 'paid')
  assert.equal((await m.AgentQuota.findOne({ where: { tenantId, agentCode: 'facturas' } }))!.extraRuns, before + order.extraRuns)
})

/* ───────────── Plan de la plataforma ───────────── */

test('el plan se paga con PayPal desde el panel: queda registrado, se renueva una vez y nadie más lo confirma', async () => {
  const statement = await api('GET', '/billing/statement')
  assert.deepEqual(statement.body.paypal, {
    amount: toUsd('25000.00'), currency: 'USD', crcPerUsd: 500, periodEnd: day(3), payable: true, opensOn: day(-4),
  })

  const checkout = await api('POST', '/billing/plan/paypal')
  assert.equal(checkout.status, 201)
  assert.deepEqual({ ...checkout.body, checkoutUrl: undefined }, { amount: '50.00', currency: 'USD', checkoutUrl: undefined })
  const orderId = new URL(checkout.body.checkoutUrl).searchParams.get('token')!
  assert.equal(orders.get(orderId)!.custom_id, `plan:${planId}:${day(3)}`)
  // Un doble clic devuelve la misma orden.
  assert.equal((await api('POST', '/billing/plan/paypal')).body.checkoutUrl, checkout.body.checkoutUrl)

  // Sin aprobar no se registra nada; otra empresa no puede usar la orden.
  assert.deepEqual((await api('POST', '/billing/plan/paypal/confirm', { orderId })).body, { status: 'unpaid' })
  assert.equal((await api('POST', '/billing/plan/paypal/confirm', { orderId }, otherOwner)).status, 404)
  assert.equal((await api('POST', '/billing/plan/paypal/confirm', { orderId: 'mal id' })).status, 400)

  approveOrder(orderId)
  assert.deepEqual((await api('POST', '/billing/plan/paypal/confirm', { orderId })).body, { status: 'paid' })
  assert.deepEqual((await api('POST', '/billing/plan/paypal/confirm', { orderId })).body, { status: 'paid' })
  const plan = (await m.Subscription.findByPk(planId))!
  assert.equal(plan.currentPeriodStart, day(3))
  assert.equal(plan.currentPeriodEnd, addCycle(day(3), 'monthly'))
  const payments = await m.SubscriptionPayment.findAll({ where: { subscriptionId: planId } })
  assert.equal(payments.length, 1)
  assert.deepEqual([payments[0]!.method, payments[0]!.status, Number(payments[0]!.amount), payments[0]!.currency], ['paypal', 'paid', 25000, 'CRC'])

  // El aviso de la misma captura llega tarde: no renueva otra vez.
  const capture = orders.get(orderId)!.captures[0]
  assert.equal((await deliver(notice('PAYMENT.CAPTURE.COMPLETED', capture))).body.result, 'ignored')
  assert.equal((await m.Subscription.findByPk(planId))!.currentPeriodEnd, addCycle(day(3), 'monthly'))

  // Ya pagado: el siguiente periodo todavía no se puede pagar.
  const early = await api('POST', '/billing/plan/paypal')
  assert.equal(early.status, 409)
  assert.equal(early.body.code, 'not_due')

  // Un reembolso deja el pago rechazado para que BVA lo revise.
  const refund = notice('PAYMENT.CAPTURE.REFUNDED', { id: 'REF-1', links: [{ rel: 'up', href: `${SANDBOX}/v2/payments/captures/${capture.id}` }] })
  assert.equal((await deliver(refund)).body.result, 'processed')
  assert.equal((await m.SubscriptionPayment.findOne({ where: { reference: capture.id } }))!.status, 'rejected')
})
