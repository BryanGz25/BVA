import { test, before, after, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { Sequelize } from 'sequelize'

// ONVO en modo prueba (llaves falsas con el formato real). Se fija antes de cargar la configuración.
process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS ??= '4'
process.env.PAYMENTS_PROVIDER = 'onvo'
process.env.ONVO_SECRET_KEY = 'onvo_test_secret_key_prueba'
process.env.ONVO_PUBLISHABLE_KEY = 'onvo_test_publishable_key_prueba'
process.env.ONVO_WEBHOOK_SECRET = 'whsec_secreto_de_prueba'

const { initModels } = await import('../src/models/index.js')
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')
const { signSessionToken } = await import('../src/utils/jwt.js')
const { syncAgentCatalog } = await import('../src/services/agentService.js')
const { ensureAgentProducts } = await import('../src/services/agentCatalog.js')
const { setPaymentGatewayForTests } = await import('../src/services/paymentGateway.js')
const { createOnvoGateway, verifyOnvoSignature, parseOnvoEvent, toMinor } = await import('../src/services/onvo.js')
const { linkPendingRecurring } = await import('../src/services/agentBilling.js')
const { AGENT_TERMS_VERSION } = await import('../src/config/agentCatalog.js')

const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(sequelize)
const SECRET = 'whsec_secreto_de_prueba'

/* ───────────── ONVO simulada: guarda cada petición y responde como la documentación ───────────── */

type Call = { method: string; path: string; body: any; auth: string | null }
const calls: Call[] = []
let sessions = 0
const fakeFetch = (async (url: string | URL, init?: RequestInit) => {
  const path = String(url).replace('https://api.onvopay.com/v1', '')
  const body = init?.body ? JSON.parse(String(init.body)) : null
  calls.push({ method: init?.method ?? 'GET', path, body, auth: new Headers(init?.headers).get('authorization') })
  const reply = (data: unknown) => new Response(JSON.stringify(data), { status: 200, headers: { 'content-type': 'application/json' } })
  if (path === '/products') return reply({ id: `prod_${calls.length}` })
  if (path === '/prices') return reply({ id: `price_${calls.length}` })
  if (path === '/checkout/sessions/one-time-link') {
    sessions++
    return reply({ id: `cs_${sessions}`, url: `https://checkout.onvopay.com/pay/cs_${sessions}`, status: 'open' })
  }
  if (path.startsWith('/subscriptions/')) return reply({ id: path.split('/')[2], cancelAtPeriodEnd: body?.cancelAtPeriodEnd })
  if (path.startsWith('/subscriptions?')) return reply({ data: onvoSubscriptions })
  if (/^\/customers\/[^/]+\/payment-methods$/.test(path)) return reply([{ id: 'pm_viejo', type: 'card', status: 'inactive' }, { id: 'pm_4242', type: 'card', status: 'active' }])
  if (path === '/subscriptions' && init?.method === 'POST') {
    const created = { id: `sub_onvo_${onvoSubscriptions.length + 1}`, status: 'trialing', metadata: body.metadata }
    onvoSubscriptions.push(created)
    return reply(created)
  }
  return new Response(JSON.stringify({ message: 'no encontrado' }), { status: 404 })
}) as typeof fetch
/** Cargos recurrentes que «existen» en la ONVO simulada. */
const onvoSubscriptions: { id: string; status: string; metadata: Record<string, string> }[] = []

/* ───────────── Servidor y datos ───────────── */

let server: Server
let baseUrl = ''
let owner = ''
let tenantId = ''

async function api(method: string, path: string, body?: unknown) {
  const response = await fetch(`${baseUrl}/api${path}`, {
    method,
    headers: { 'content-type': 'application/json', origin: config.corsOrigins[0], cookie: owner },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return { status: response.status, body: (await response.json()) as any }
}

/** Aviso firmado como lo firma ONVO: HMAC-SHA256 de `t.cuerpo` con el secreto del webhook. */
function signed(event: Record<string, unknown>, { secret = SECRET, at = Math.floor(Date.now() / 1000) } = {}) {
  const raw = JSON.stringify(event)
  const signature = createHmac('sha256', secret).update(`${at}.${raw}`).digest('hex')
  return { raw, header: `t=${at},v1=${signature}` }
}
async function deliver(event: Record<string, unknown>, options?: Parameters<typeof signed>[1], header?: string) {
  const s = signed(event, options)
  const response = await fetch(`${baseUrl}/api/webhooks/payments/onvo`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'X-Onvo-Signature': header ?? s.header },
    body: s.raw,
  })
  return { status: response.status, body: (await response.json()) as any }
}
let eventCount = 0
const event = (type: string, object: Record<string, unknown>, extra: Record<string, unknown> = {}) => ({
  id: `evt_${++eventCount}`, object: 'event', createdAt: new Date().toISOString(), mode: 'test', accountId: 'acct_bva', type,
  data: { object }, ...extra,
})

before(async () => {
  await sequelize.sync({ force: true })
  await syncAgentCatalog()
  await ensureAgentProducts()
  const tenant = await m.Tenant.create({ slug: 'empresa-onvo', name: 'Empresa ONVO', status: 'active' })
  tenantId = String(tenant.id)
  const day = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString().slice(0, 10)
  await m.Subscription.create({ tenantId, plan: 'starter', status: 'active', price: '0.00', currentPeriodStart: day(-1), currentPeriodEnd: day(29) })
  const user = await m.User.createUser({ tenantId, email: 'duena@onvo.cr', password: 'ClaveSegura2026', fullName: 'Dueña', role: 'owner' }, { rounds: 4 })
  const session = await m.Session.start({ kind: 'user', subjectId: String(user.id), tenantId, ip: '127.0.0.1', userAgent: 'test' })
  owner = `${config.session.cookieName}=${signSessionToken({ subjectId: String(user.id), sessionId: session.id, kind: 'user', tenantId, role: 'owner' }, session.expiresAt, config.jwt)}`
  server = createApp().listen(0)
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

after(async () => {
  setPaymentGatewayForTests(undefined)
  server.close()
  await sequelize.close()
})

beforeEach(() => {
  const settings = config.payments.gateway
  assert.equal(settings?.provider, 'onvo')
  setPaymentGatewayForTests(createOnvoGateway(settings as Extract<typeof settings, { provider: 'onvo' }>, fakeFetch))
})

/* ───────────── Firma y traducción de avisos ───────────── */

test('la firma de ONVO se verifica con el cuerpo crudo, el secreto y la marca de tiempo', () => {
  const now = Date.now()
  const { raw, header } = signed({ id: 'evt_x' }, { at: Math.floor(now / 1000) })
  const body = Buffer.from(raw)
  assert.equal(verifyOnvoSignature(body, header, SECRET, now), true)
  assert.equal(verifyOnvoSignature(Buffer.from(raw + ' '), header, SECRET, now), false)
  assert.equal(verifyOnvoSignature(body, header, 'whsec_otro', now), false)
  assert.equal(verifyOnvoSignature(body, header, SECRET, now + 301_000), false)
  assert.equal(verifyOnvoSignature(body, undefined, SECRET, now), false)
  assert.equal(verifyOnvoSignature(body, 't=abc,v1=xyz', SECRET, now), false)
  // Rotación del secreto: llegan dos v1 y basta que uno coincida.
  const old = signed({ id: 'evt_x' }, { secret: 'whsec_viejo', at: Math.floor(now / 1000) }).header.split('v1=')[1]
  assert.equal(verifyOnvoSignature(body, `${header},v1=${old}`, SECRET, now), true)
})

test('cada evento de ONVO se traduce al de BVA y los que no se usan se ignoran', () => {
  const parse = (e: Record<string, unknown>) => parseOnvoEvent(Buffer.from(JSON.stringify(e)))
  assert.deepEqual(
    { ...parse(event('checkout_session.succeeded', { id: 'cs_9', subscriptionId: 'sub_9', paymentIntentId: 'pi_9', customerId: 'cus_9' })), occurredAt: null, id: null },
    { id: null, mode: 'test', occurredAt: null, type: 'checkout.paid', orderRef: 'cs_9', subscriptionRef: 'sub_9', paymentRef: 'pi_9', customerRef: 'cus_9' },
  )
  assert.equal(parse(event('subscription_renewal.succeeded', { subscriptionId: 's', paymentIntentId: 'p' }))?.type, 'renewal.paid')
  assert.equal(parse(event('subscription_renewal.failed', { subscriptionId: 's', attemptCount: 1 }))?.type, 'renewal.failed')
  assert.equal(parse(event('refund.succeeded', { paymentIntentId: 'p' }))?.type, 'payment.refunded')
  assert.equal(parse(event('dispute.created', { paymentIntentId: 'p' }))?.type, 'payment.disputed')
  assert.equal(parse(event('payment_intent.failed', { id: 'p' })), null)
  assert.equal(parse(event('webhook_endpoint.test', { id: 'w' })), null)
  assert.throws(() => parseOnvoEvent(Buffer.from('no es json')), /Aviso no válido/)
  assert.throws(() => parse({ id: 'evt', type: 'refund.succeeded', mode: 'test', createdAt: 'ayer', data: { object: {} } }), /Aviso no válido/)
})

/* ───────────── Compra, activación, renovación, cancelación ───────────── */

test('una suscripción crea el precio mensual una sola vez y manda a la página de pago de ONVO', async () => {
  calls.length = 0
  const res = await api('POST', '/agent-store/orders', { kind: 'agent', code: 'facturas', termsAccepted: true, termsVersion: AGENT_TERMS_VERSION })
  assert.equal(res.status, 201)
  assert.match(res.body.order.checkoutUrl, /^https:\/\/checkout\.onvopay\.com\/pay\/cs_/)
  assert.deepEqual(calls.map((c) => `${c.method} ${c.path}`), ['POST /products', 'POST /prices', 'POST /checkout/sessions/one-time-link'])
  assert.ok(calls.every((c) => c.auth === 'Bearer onvo_test_secret_key_prueba'))
  const price = calls[1]!.body
  assert.equal(price.type, 'recurring')
  assert.deepEqual(price.recurring, { interval: 'month', intervalCount: 1 })
  assert.equal(price.currency, 'CRC')
  assert.equal(price.unitAmount, toMinor(res.body.order.total))
  const session = calls[2]!.body
  assert.deepEqual(session.lineItems, [{ quantity: 1, priceId: 'price_2', priceType: 'recurring' }])
  assert.deepEqual(session.paymentMethodTypes, ['card'])
  assert.equal(session.metadata.bvaOrderId, String(res.body.order.id))
  assert.match(session.redirectUrl, new RegExp(`[?&]pago=${res.body.order.id}`))

  // Otra empresa (o la misma después) con el mismo monto reutiliza el precio guardado.
  const order = await m.AgentOrder.findByPk(res.body.order.id)
  await order!.update({ status: 'expired', openKey: null })
  calls.length = 0
  await api('POST', '/agent-store/orders', { kind: 'agent', code: 'facturas', termsAccepted: true, termsVersion: AGENT_TERMS_VERSION })
  assert.deepEqual(calls.map((c) => c.path), ['/checkout/sessions/one-time-link'])
})

test('el aviso firmado activa el agente; repetido no duplica; firma falsa, otro modo o compra ajena no hacen nada', async () => {
  const res = await api('POST', '/agent-store/orders', { kind: 'agent', code: 'redes', termsAccepted: true, termsVersion: AGENT_TERMS_VERSION })
  const order = await m.AgentOrder.findByPk(res.body.order.id)
  const paid = event('checkout_session.succeeded', { id: order!.providerRef, status: 'complete', subscriptionId: 'sub_redes', paymentIntentId: 'pi_redes' })

  assert.equal((await deliver(paid, undefined, 't=1,v1=' + '0'.repeat(64))).status, 401)
  assert.equal((await deliver(paid, { secret: 'whsec_otro' })).status, 401)
  assert.equal((await deliver({ ...paid, id: 'evt_live', mode: 'live' })).body.result, 'ignored')
  assert.equal((await m.AgentOrder.findByPk(order!.id))!.status, 'pending')

  const ok = await deliver(paid)
  assert.deepEqual(ok, { status: 200, body: { received: true, result: 'processed' } })
  const sub = await m.AgentSubscription.findOne({ where: { orderId: order!.id } })
  assert.equal(sub?.providerRef, 'sub_redes')
  assert.equal(sub?.status, 'active')
  assert.equal(await m.AgentPayment.count({ where: { providerPaymentRef: 'pi_redes' } }), 1)
  assert.equal((await deliver(paid)).body.result, 'ignored')
  assert.equal(await m.AgentPayment.count({ where: { providerPaymentRef: 'pi_redes' } }), 1)

  const unknown = await deliver(event('checkout_session.succeeded', { id: 'cs_ajena', paymentIntentId: 'pi_x' }))
  assert.equal(unknown.body.result, 'rejected')
  assert.equal((await deliver(event('webhook_endpoint.test', { id: 'we_1' }))).body.result, 'ignored')
})

test('renovación, fallo con gracia, reembolso y cancelación al fin del periodo siguen a ONVO', async () => {
  const sub = (await m.AgentSubscription.findOne({ where: { providerRef: 'sub_redes' } }))!
  const end = sub.currentPeriodEnd

  const renewed = await deliver(event('subscription_renewal.succeeded', { subscriptionId: 'sub_redes', paymentIntentId: 'pi_renov_1', attemptCount: 1 }))
  assert.equal(renewed.body.result, 'processed')
  await sub.reload()
  assert.equal(sub.currentPeriodStart.getTime(), end.getTime())
  assert.equal(await m.AgentPayment.count({ where: { subscriptionId: sub.id } }), 2)

  assert.equal((await deliver(event('subscription_renewal.failed', { subscriptionId: 'sub_redes', attemptCount: 1, subscriptionStatus: 'past_due' }))).body.result, 'processed')
  assert.equal((await sub.reload()).status, 'grace')
  await deliver(event('subscription_renewal.succeeded', { subscriptionId: 'sub_redes', paymentIntentId: 'pi_renov_2' }))
  assert.equal((await sub.reload()).status, 'active')

  calls.length = 0
  const cancel = await api('POST', `/agent-store/subscriptions/${sub.id}/cancel`)
  assert.equal(cancel.status, 200)
  assert.deepEqual(calls.map((c) => [c.path, c.body]), [['/subscriptions/sub_redes', { cancelAtPeriodEnd: true }]])
  const resume = await api('POST', `/agent-store/subscriptions/${sub.id}/resume`)
  assert.equal(resume.status, 200)
  assert.deepEqual(calls[1], { method: 'POST', path: '/subscriptions/sub_redes', body: { cancelAtPeriodEnd: false }, auth: 'Bearer onvo_test_secret_key_prueba' })

  assert.equal((await deliver(event('refund.succeeded', { id: 're_1', paymentIntentId: 'pi_renov_2', status: 'succeeded' }))).body.result, 'processed')
  await sub.reload()
  assert.equal(sub.status, 'paused')
  assert.equal(sub.pausedReason, 'refund')
})

test('las ejecuciones extra se cobran como pago único (con SINPE Móvil) y se suman al pagar', async () => {
  // El reembolso de la prueba anterior pausó el agente: se reactiva para poder comprar extra.
  const sub = (await m.AgentSubscription.findOne({ where: { providerRef: 'sub_redes' } }))!
  await sub.update({ status: 'active', pausedReason: null })
  await m.AgentLicense.update({ suspendedAt: null }, { where: { subscriptionId: sub.id } })
  calls.length = 0
  const res = await api('POST', '/agent-store/orders', { kind: 'extra_runs', code: 'extra100', agentCode: 'redes', quantity: 2, termsAccepted: true, termsVersion: AGENT_TERMS_VERSION })
  assert.equal(res.status, 201, JSON.stringify(res.body))
  assert.deepEqual(calls.map((c) => c.path), ['/checkout/sessions/one-time-link'])
  const session = calls[0]!.body
  assert.deepEqual(session.lineItems, [{ quantity: 1, unitAmount: toMinor(res.body.order.total), currency: 'CRC', description: `Ejecuciones extra (${res.body.order.extraRuns}) · IVA incluido` }])
  assert.deepEqual(session.paymentMethodTypes, ['card', 'mobile_number'])
  const before = (await m.AgentQuota.findOne({ where: { tenantId, agentCode: 'redes' } }))!.extraRuns
  const order = await m.AgentOrder.findByPk(res.body.order.id)
  const paid = await deliver(event('checkout_session.succeeded', { id: order!.providerRef, paymentIntentId: 'pi_extra' }))
  assert.equal(paid.body.result, 'processed')
  assert.equal((await m.AgentQuota.findOne({ where: { tenantId, agentCode: 'redes' } }))!.extraRuns, before + res.body.order.extraRuns)
})

/* ───────────── Primer mes en Checkout, luego cargo recurrente con la tarjeta guardada ───────────── */

/** Espera a que se cumpla algo que corre después de responder el webhook (máx. ~3 s). */
async function eventually(check: () => Promise<boolean>) {
  for (let i = 0; i < 30; i++) {
    if (await check()) return
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  assert.fail('no ocurrió a tiempo')
}

test('como en la cuenta real: Checkout cobra el primer mes sin cargo recurrente y BVA lo crea con la tarjeta guardada', async () => {
  const res = await api('POST', '/agent-store/orders', { kind: 'agent', code: 'citas', termsAccepted: true, termsVersion: AGENT_TERMS_VERSION })
  const order = (await m.AgentOrder.findByPk(res.body.order.id))!
  calls.length = 0
  // Así respondió ONVO en la cuenta de pruebas: pago único, sin subscriptionId, con el cliente y la tarjeta.
  const paid = await deliver(event('checkout_session.succeeded', {
    id: order.providerRef, status: 'complete', paymentMode: 'payment', subscriptionId: null, paymentIntentId: 'pi_citas', customerId: 'cus_citas',
  }))
  assert.equal(paid.body.result, 'processed')
  const sub = (await m.AgentSubscription.findOne({ where: { orderId: order.id } }))!
  assert.equal(sub.status, 'active')
  assert.equal((await m.PaymentCustomer.findOne({ where: { tenantId, provider: 'onvo' } }))!.providerRef, 'cus_citas')

  // El cargo recurrente se crea después de responder a ONVO, con la tarjeta activa y prueba hasta el fin del mes pagado.
  await eventually(async () => !(await sub.reload()).providerRef.endsWith('_sub'))
  assert.equal(sub.providerRef, 'sub_onvo_1')
  const create = calls.find((c) => c.method === 'POST' && c.path === '/subscriptions')!.body
  assert.equal(create.customerId, 'cus_citas')
  assert.equal(create.paymentMethodId, 'pm_4242')
  assert.deepEqual(create.items, [{ priceId: (await m.AgentProduct.findOne({ where: { kind: 'agent', code: 'citas' } }))!.providerPrices![`onvo:test:${toMinor(sub.total)}`], quantity: 1 }])
  assert.ok(create.trialPeriodDays >= 28 && create.trialPeriodDays <= 31, `trialPeriodDays = ${create.trialPeriodDays}`)
  assert.equal(create.metadata.bvaSubscriptionId, String(sub.id))
  // Nada que repetir: ya no queda pendiente.
  calls.length = 0
  assert.equal(await linkPendingRecurring(), 0)
  assert.equal(calls.length, 0)

  // El periodo de prueba de ONVO llega como una renovación de 0: no adelanta el mes. El cobro real sí.
  const end = sub.currentPeriodEnd.getTime()
  assert.equal((await deliver(event('subscription_renewal.succeeded', { subscriptionId: 'sub_onvo_1', total: 0, invoiceStatus: 'paid' }))).body.result, 'ignored')
  assert.equal((await sub.reload()).currentPeriodEnd.getTime(), end)
  assert.equal((await deliver(event('subscription_renewal.succeeded', { subscriptionId: 'sub_onvo_1', total: 1683700, paymentIntentId: 'pi_mes2' }))).body.result, 'processed')
  assert.equal((await sub.reload()).currentPeriodStart.getTime(), end)
})

test('si el cargo recurrente ya existía en ONVO no se crea otro, y una cancelada antes de enlazar no se enlaza', async () => {
  const res = await api('POST', '/agent-store/orders', { kind: 'agent', code: 'ventas', termsAccepted: true, termsVersion: AGENT_TERMS_VERSION })
  const order = (await m.AgentOrder.findByPk(res.body.order.id))!
  // Sin pasarela no se enlaza nada: queda pendiente con el agente activo.
  setPaymentGatewayForTests(null)
  await deliver(event('checkout_session.succeeded', { id: order.providerRef, paymentIntentId: 'pi_ventas', customerId: 'cus_citas' }))
  const sub = (await m.AgentSubscription.findOne({ where: { orderId: order.id } }))!
  assert.ok(sub.providerRef.endsWith('_sub'))
  assert.equal(sub.status, 'active')
  const settings = config.payments.gateway as Extract<typeof config.payments.gateway, { provider: 'onvo' }>
  setPaymentGatewayForTests(createOnvoGateway(settings, fakeFetch))

  // Un intento anterior sí lo creó en ONVO (se cayó la respuesta): se reutiliza.
  onvoSubscriptions.push({ id: 'sub_onvo_previo', status: 'trialing', metadata: { bvaSubscriptionId: String(sub.id) } })
  calls.length = 0
  assert.equal(await linkPendingRecurring(), 1)
  assert.equal((await sub.reload()).providerRef, 'sub_onvo_previo')
  assert.equal(calls.some((c) => c.method === 'POST' && c.path === '/subscriptions'), false)

  // Cancelar antes de enlazar no llama a ONVO y la suscripción ya no se enlaza (no renueva).
  const res2 = await api('POST', '/agent-store/orders', { kind: 'agent', code: 'rag', termsAccepted: true, termsVersion: AGENT_TERMS_VERSION })
  const order2 = (await m.AgentOrder.findByPk(res2.body.order.id))!
  setPaymentGatewayForTests(null)
  await deliver(event('checkout_session.succeeded', { id: order2.providerRef, paymentIntentId: 'pi_rag', customerId: 'cus_citas' }))
  setPaymentGatewayForTests(createOnvoGateway(settings, fakeFetch))
  const sub2 = (await m.AgentSubscription.findOne({ where: { orderId: order2.id } }))!
  calls.length = 0
  assert.equal((await api('POST', `/agent-store/subscriptions/${sub2.id}/cancel`)).status, 200)
  assert.equal(calls.length, 0)
  assert.equal(await linkPendingRecurring(), 0)
  assert.ok((await sub2.reload()).providerRef.endsWith('_sub'))
})
