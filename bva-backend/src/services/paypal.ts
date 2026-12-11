import type { PaypalConfig } from '../config/payments.js'
import { config } from '../config/env.js'
import { AgentProduct, type AgentOrder } from '../models/index.js'
import { HttpError } from '../utils/httpError.js'
import { logger } from '../utils/logger.js'
import type { Checkout, GatewayEvent, PaymentGateway } from './paymentGateway.js'

/**
 * PayPal (https://developer.paypal.com/docs/api). PayPal no acepta colones: se cobra en dólares al
 * tipo de cambio de referencia (`AGENTS_CRC_PER_USD`) y BVA sigue llevando sus cuentas en colones.
 * - Ejecuciones extra y el plan de la plataforma: una orden de pago único (Orders v2). El servidor la
 *   captura cuando PayPal avisa que el cliente la aprobó (o cuando el cliente vuelve).
 * - Agentes y paquetes: una suscripción mensual de PayPal (Subscriptions v1) con un plan en dólares
 *   por producto y monto. PayPal cobra el primer mes al aprobarla y los siguientes solo.
 * Nada se activa por la redirección del navegador: solo por el aviso firmado o por lo que el
 * servidor le pregunta a PayPal.
 */

type Fetch = typeof fetch
type Json = Record<string, unknown>

const TIMEOUT_MS = 15_000
const BRAND = 'BVA Business Solutions'

/** Colones → dólares al tipo de cambio de referencia, con dos decimales (mínimo un centavo). */
export function toUsd(crc: string | number, rate = config.payments.crcPerUsd): string {
  const cents = Math.max(1, Math.round((Number(crc) / rate) * 100))
  return (cents / 100).toFixed(2)
}

/* ───────────── Peticiones ───────────── */

const tokens = new Map<string, { value: string; expires: number }>()

let testFetch: Fetch | undefined

/** Solo pruebas: PayPal falsa para todas las peticiones (undefined vuelve a la real) y sin tokens guardados. */
export function setPaypalFetchForTests(fetcher: Fetch | undefined): void {
  testFetch = fetcher
  tokens.clear()
}

export type PaypalRequest = <T = Json>(method: 'GET' | 'POST', path: string, body?: Json | string, headers?: Record<string, string>) => Promise<T>

/**
 * Petición a la API de PayPal con un token de acceso (se pide una vez y se guarda hasta un minuto
 * antes de vencer). Un error de PayPal se registra completo y al cliente le llega un 502 genérico.
 */
export function paypalRequest(settings: PaypalConfig, fetcher?: Fetch): PaypalRequest {
  const doFetch: Fetch = (...args) => (fetcher ?? testFetch ?? fetch)(...args)
  async function send(method: string, path: string, body: string | undefined, headers: Record<string, string>): Promise<Json> {
    let response: Response
    try {
      response = await doFetch(`${settings.apiUrl}${path}`, { method, headers, body, signal: AbortSignal.timeout(TIMEOUT_MS) })
    } catch (error) {
      logger.error('PayPal no respondió', { path, error })
      throw new HttpError(502, 'PayPal no respondió. Inténtelo de nuevo en unos minutos.', { code: 'gateway_unavailable' })
    }
    const text = await response.text()
    if (!response.ok) {
      logger.error('PayPal rechazó la petición', { path, status: response.status, body: text.slice(0, 500) })
      throw new HttpError(502, 'PayPal rechazó la operación. Inténtelo de nuevo o escríbanos.', { code: 'gateway_error' })
    }
    return text ? (JSON.parse(text) as Json) : {}
  }

  async function accessToken(): Promise<string> {
    const key = `${settings.mode}:${settings.clientId}`
    const cached = tokens.get(key)
    if (cached && cached.expires > Date.now() + 60_000) return cached.value
    const basic = Buffer.from(`${settings.clientId}:${settings.clientSecret}`).toString('base64')
    const data = await send('POST', '/v1/oauth2/token', 'grant_type=client_credentials', {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
    })
    const value = typeof data.access_token === 'string' ? data.access_token : ''
    if (!value) throw new HttpError(502, 'PayPal no entregó el acceso.', { code: 'gateway_error' })
    tokens.set(key, { value, expires: Date.now() + Number(data.expires_in ?? 0) * 1000 })
    return value
  }

  return async <T>(method: 'GET' | 'POST', path: string, body?: Json | string, headers: Record<string, string> = {}) =>
    (await send(method, path, body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body), {
      Authorization: `Bearer ${await accessToken()}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...headers,
    })) as T
}

/* ───────────── Formas de PayPal ───────────── */

type Link = { rel?: string; href?: string }
export type PaypalCapture = {
  id: string
  status?: string
  custom_id?: string
  amount?: { value?: string; currency_code?: string }
  create_time?: string
  supplementary_data?: { related_ids?: { order_id?: string } }
}
export type PaypalOrder = {
  id: string
  status?: string
  links?: Link[]
  purchase_units?: { custom_id?: string; amount?: { value?: string; currency_code?: string }; payments?: { captures?: PaypalCapture[] } }[]
}
type PaypalSubscription = { id: string; status?: string; links?: Link[] }

const link = (links: Link[] | undefined, ...rels: string[]) => links?.find((l) => l.rel && rels.includes(l.rel))?.href

/** Adónde vuelve el cliente: la misma URL con la compra (`pago`) o sin ella si cancela en PayPal. */
function returnUrls(returnUrl: string, id: string | number) {
  const success = new URL(returnUrl)
  success.searchParams.set('pago', String(id))
  return { return_url: success.toString(), cancel_url: returnUrl }
}

/** Orden de pago único en dólares. `requestId` hace que repetir la petición no cree otra orden. */
export async function createPaypalOrder(
  request: PaypalRequest,
  input: { customId: string; description: string; amount: string; returnUrl: string; cancelUrl: string; requestId: string },
): Promise<{ id: string; url: string }> {
  const created = await request<PaypalOrder>(
    'POST',
    '/v2/checkout/orders',
    {
      intent: 'CAPTURE',
      purchase_units: [{ custom_id: input.customId, description: input.description.slice(0, 127), amount: { currency_code: 'USD', value: input.amount } }],
      payment_source: {
        paypal: {
          experience_context: {
            brand_name: BRAND,
            shipping_preference: 'NO_SHIPPING',
            user_action: 'PAY_NOW',
            return_url: input.returnUrl,
            cancel_url: input.cancelUrl,
          },
        },
      },
    },
    { 'PayPal-Request-Id': input.requestId },
  )
  const url = link(created.links, 'payer-action', 'approve')
  if (!created?.id || !url) throw new HttpError(502, 'PayPal no devolvió el enlace de pago.', { code: 'gateway_error' })
  return { id: created.id, url }
}

/**
 * La orden con su captura: si el cliente ya la aprobó, la captura (una sola vez gracias al
 * `PayPal-Request-Id`); si ya estaba capturada, la devuelve tal cual.
 */
export async function captureIfApproved(request: PaypalRequest, orderId: string): Promise<PaypalOrder> {
  const id = encodeURIComponent(orderId)
  const order = await request<PaypalOrder>('GET', `/v2/checkout/orders/${id}`)
  if (order.status !== 'APPROVED') return order
  return request<PaypalOrder>('POST', `/v2/checkout/orders/${id}/capture`, {}, { 'PayPal-Request-Id': `bva-capture-${orderId}` })
}

export const capturesOf = (order: PaypalOrder): PaypalCapture[] => order.purchase_units?.flatMap((u) => u.payments?.captures ?? []) ?? []
export const customIdOf = (order: PaypalOrder) => order.purchase_units?.[0]?.custom_id ?? ''

/** Aviso de BVA a partir de una captura de PayPal. El id es el de la captura: llegue por donde llegue, se aplica una vez. */
export function captureEvent(capture: PaypalCapture, orderRef: string, mode: GatewayEvent['mode']): GatewayEvent | null {
  const occurredAt = capture.create_time ? new Date(capture.create_time) : new Date()
  const base = { id: `capture_${capture.id}`, mode, orderRef, paymentRef: capture.id, occurredAt: Number.isNaN(occurredAt.getTime()) ? new Date() : occurredAt }
  if (capture.status === 'COMPLETED') return { ...base, type: 'checkout.paid' }
  if (capture.status === 'DECLINED' || capture.status === 'FAILED') return { ...base, type: 'checkout.failed' }
  return null // PENDING: PayPal avisa cuando se resuelva.
}

/* ───────────── Pasarela de los agentes ───────────── */

/** Plan mensual en dólares del producto, creado una vez por modo y monto (caché en AgentProduct). */
async function billingPlan(request: PaypalRequest, settings: PaypalConfig, order: AgentOrder, amount: string): Promise<string> {
  const product = await AgentProduct.findOne({ where: { kind: order.kind, code: order.productCode } })
  if (!product) throw new HttpError(404, 'Ese producto no está a la venta')
  const key = `paypal:${settings.mode}:${Math.round(Number(amount) * 100)}`
  const productKey = `paypal:${settings.mode}:product`
  const prices = product.providerPrices ?? {}
  if (prices[key]) return prices[key]
  const productId =
    prices[productKey] ??
    (await request<{ id: string }>('POST', '/v1/catalogs/products', {
      name: product.name.slice(0, 127),
      description: `BVA · ${product.name}`.slice(0, 256),
      type: 'SERVICE',
      category: 'SOFTWARE',
    })).id
  const plan = await request<{ id: string }>('POST', '/v1/billing/plans', {
    product_id: productId,
    name: `${product.name} mensual`.slice(0, 127),
    description: 'Cobro mensual, IVA incluido'.slice(0, 127),
    status: 'ACTIVE',
    billing_cycles: [
      {
        frequency: { interval_unit: 'MONTH', interval_count: 1 },
        tenure_type: 'REGULAR',
        sequence: 1,
        total_cycles: 0,
        pricing_scheme: { fixed_price: { value: amount, currency_code: 'USD' } },
      },
    ],
    payment_preferences: { auto_bill_outstanding: true, payment_failure_threshold: 1 },
  })
  if (!productId || !plan?.id) throw new HttpError(502, 'PayPal no devolvió el plan de cobro.', { code: 'gateway_error' })
  await product.update({ providerPrices: { ...prices, [productKey]: productId, [key]: plan.id } })
  return plan.id
}

/** Suspende o reactiva el cobro en PayPal solo si hace falta (PayPal rechaza repetirlo). */
async function setRenewal(request: PaypalRequest, ref: string, renew: boolean): Promise<void> {
  const id = encodeURIComponent(ref)
  const current = await request<PaypalSubscription>('GET', `/v1/billing/subscriptions/${id}`)
  if (renew ? current.status !== 'SUSPENDED' : current.status !== 'ACTIVE') return
  await request('POST', `/v1/billing/subscriptions/${id}/${renew ? 'activate' : 'suspend'}`, {
    reason: renew ? 'El cliente volvió a renovar en BVA' : 'El cliente canceló la renovación en BVA',
  })
}

/** El primer cobro de una suscripción ya activa, según la lista de transacciones de PayPal. */
async function firstSale(request: PaypalRequest, order: AgentOrder, mode: GatewayEvent['mode']): Promise<GatewayEvent[]> {
  const ref = order.providerRef!
  const sub = await request<PaypalSubscription>('GET', `/v1/billing/subscriptions/${encodeURIComponent(ref)}`)
  if (sub.status !== 'ACTIVE') return []
  const since = new Date((order.createdAt ?? new Date()).getTime() - 86_400_000).toISOString()
  const until = new Date(Date.now() + 3_600_000).toISOString()
  const list = await request<{ transactions?: { id: string; status?: string; time?: string }[] }>(
    'GET',
    `/v1/billing/subscriptions/${encodeURIComponent(ref)}/transactions?start_time=${encodeURIComponent(since)}&end_time=${encodeURIComponent(until)}`,
  )
  const paid = (list.transactions ?? []).filter((t) => t.status === 'COMPLETED').sort((a, b) => String(a.time).localeCompare(String(b.time)))[0]
  if (!paid) return []
  return [{ id: `sale_${paid.id}`, type: 'checkout.paid', mode, orderRef: ref, subscriptionRef: ref, paymentRef: paid.id, occurredAt: paid.time ? new Date(paid.time) : new Date() }]
}

export function createPaypalGateway(settings: PaypalConfig, fetcher?: Fetch): PaymentGateway {
  const request = paypalRequest(settings, fetcher)
  return {
    name: 'paypal',
    mode: settings.mode,
    async createCheckout(order, returnUrl): Promise<Checkout> {
      const amount = toUsd(order.total)
      const charge = { amount, currency: 'USD' }
      const urls = returnUrls(returnUrl, order.id)
      if (order.kind === 'extra_runs') {
        const created = await createPaypalOrder(request, {
          customId: `agent:${order.id}`,
          description: `BVA · Ejecuciones extra (${order.extraRuns}) · IVA incluido`,
          amount,
          returnUrl: urls.return_url,
          cancelUrl: urls.cancel_url,
          requestId: `bva-agent-order-${order.id}`,
        })
        return { providerRef: created.id, checkoutUrl: created.url, charge }
      }
      const sub = await request<PaypalSubscription>(
        'POST',
        '/v1/billing/subscriptions',
        {
          plan_id: await billingPlan(request, settings, order, amount),
          custom_id: `agent:${order.id}`,
          application_context: { brand_name: BRAND, shipping_preference: 'NO_SHIPPING', user_action: 'SUBSCRIBE_NOW', ...urls },
        },
        { 'PayPal-Request-Id': `bva-agent-sub-${order.id}` },
      )
      const url = link(sub.links, 'approve')
      if (!sub?.id || !url) throw new HttpError(502, 'PayPal no devolvió el enlace de pago.', { code: 'gateway_error' })
      return { providerRef: sub.id, checkoutUrl: url, charge }
    },
    cancelRecurring: (ref) => setRenewal(request, ref, false),
    resumeRecurring: (ref) => setRenewal(request, ref, true),
    async confirm(order) {
      if (!order.providerRef) return []
      if (order.kind !== 'extra_runs') return firstSale(request, order, settings.mode)
      const paid = await captureIfApproved(request, order.providerRef)
      return capturesOf(paid)
        .map((c) => captureEvent(c, order.providerRef!, settings.mode))
        .filter((e): e is GatewayEvent => e !== null)
    },
  }
}

/* ───────────── Avisos (webhook) ───────────── */

const HEADER_NAMES = ['auth-algo', 'cert-url', 'transmission-id', 'transmission-sig', 'transmission-time'] as const

/**
 * Comprueba el aviso con PayPal (`/v1/notifications/verify-webhook-signature`). Se le manda el
 * cuerpo tal como llegó, sin volver a serializarlo, para que la firma coincida byte a byte.
 */
export async function verifyPaypalNotice(request: PaypalRequest, settings: PaypalConfig, header: (name: string) => string | undefined, raw: Buffer): Promise<boolean> {
  const values = HEADER_NAMES.map((name) => header(`paypal-${name}`) ?? '')
  if (values.some((v) => !v || v.length > 2000)) return false
  const [auth_algo, cert_url, transmission_id, transmission_sig, transmission_time] = values
  if (!/^https:\/\/api(-m)?\.(sandbox\.)?paypal\.com\//.test(cert_url!)) return false
  const fields = JSON.stringify({ auth_algo, cert_url, transmission_id, transmission_sig, transmission_time, webhook_id: settings.webhookId })
  const body = `${fields.slice(0, -1)},"webhook_event":${raw.toString('utf8')}}`
  const result = await request<{ verification_status?: string }>('POST', '/v1/notifications/verify-webhook-signature', body)
  return result.verification_status === 'SUCCESS'
}

/** Lo que BVA hace con cada aviso de PayPal. Algunos necesitan la base o pedirle algo a PayPal. */
export type PaypalNotice =
  | { kind: 'event'; event: GatewayEvent }
  /** El cliente aprobó una orden de pago único: hay que capturarla. */
  | { kind: 'approved'; orderId: string }
  /** Una captura terminada: de una compra de agentes o del plan (según `custom_id`). */
  | { kind: 'capture'; capture: PaypalCapture }
  /** Un cobro de una suscripción: el primero (compra) o una renovación, según exista ya en BVA. */
  | { kind: 'sale'; saleId: string; subscriptionRef: string; occurredAt: Date }
  /** Reembolso o disputa de un cobro (del plan o de los agentes). */
  | { kind: 'reversal'; type: 'payment.refunded' | 'payment.disputed'; paymentRef: string; id: string; occurredAt: Date }

const str = (value: unknown) => (typeof value === 'string' && value.length > 0 && value.length <= 200 ? value : undefined)

/** Traduce el aviso. null = un tipo que BVA no usa (se responde 200 igual). */
export function parsePaypalNotice(raw: Buffer, mode: GatewayEvent['mode']): PaypalNotice | null {
  let body: Json
  try {
    body = JSON.parse(raw.toString('utf8')) as Json
  } catch {
    throw new HttpError(400, 'Aviso no válido')
  }
  const id = str(body.id)
  const type = str(body.event_type)
  const resource = body.resource as Json | undefined
  const occurredAt = new Date(String(body.create_time))
  if (!id || !type || !resource || typeof resource !== 'object' || Number.isNaN(occurredAt.getTime())) throw new HttpError(400, 'Aviso no válido')
  const resourceId = str(resource.id)
  switch (type) {
    case 'CHECKOUT.ORDER.APPROVED':
      return resourceId ? { kind: 'approved', orderId: resourceId } : null
    case 'PAYMENT.CAPTURE.COMPLETED':
    case 'PAYMENT.CAPTURE.DENIED':
      return resourceId ? { kind: 'capture', capture: resource as PaypalCapture } : null
    case 'PAYMENT.SALE.COMPLETED': {
      const subscriptionRef = str(resource.billing_agreement_id)
      return resourceId && subscriptionRef ? { kind: 'sale', saleId: resourceId, subscriptionRef, occurredAt } : null
    }
    case 'BILLING.SUBSCRIPTION.PAYMENT.FAILED':
      return resourceId ? { kind: 'event', event: { id, type: 'renewal.failed', mode, subscriptionRef: resourceId, occurredAt } } : null
    case 'BILLING.SUBSCRIPTION.CANCELLED':
    case 'BILLING.SUBSCRIPTION.EXPIRED':
      return resourceId ? { kind: 'event', event: { id, type: 'subscription.ending', mode, subscriptionRef: resourceId, occurredAt } } : null
    case 'PAYMENT.CAPTURE.REFUNDED': {
      const up = link(resource.links as Link[] | undefined, 'up')
      const captureId = up?.match(/\/captures\/([^/?#]+)/)?.[1]
      return captureId ? { kind: 'reversal', type: 'payment.refunded', paymentRef: captureId, id, occurredAt } : null
    }
    case 'PAYMENT.SALE.REFUNDED': {
      const saleId = str(resource.sale_id)
      return saleId ? { kind: 'reversal', type: 'payment.refunded', paymentRef: saleId, id, occurredAt } : null
    }
    case 'CUSTOMER.DISPUTE.CREATED': {
      const disputed = (resource.disputed_transactions as { seller_transaction_id?: string }[] | undefined)?.[0]
      const ref = str(disputed?.seller_transaction_id)
      return ref ? { kind: 'reversal', type: 'payment.disputed', paymentRef: ref, id, occurredAt } : null
    }
    default:
      return null
  }
}
