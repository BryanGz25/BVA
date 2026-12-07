import { createHmac, timingSafeEqual } from 'node:crypto'
import type { PaymentGatewayConfig } from '../config/payments.js'
import { AgentProduct, PaymentCustomer, type AgentOrder, type AgentSubscription } from '../models/index.js'
import { HttpError } from '../utils/httpError.js'
import { logger } from '../utils/logger.js'
import { isPendingRecurring, type Checkout, type GatewayEvent, type PaymentGateway } from './paymentGateway.js'

/**
 * ONVO Pay (https://docs.onvopay.com). El cliente paga en la página de Checkout de ONVO
 * (`/v1/checkout/sessions/one-time-link`). La activación llega SOLO por el webhook firmado.
 * - Ejecuciones extra: un monto único (tarjeta o SINPE Móvil).
 * - Agentes y paquetes: Checkout cobra el PRIMER MES como pago único (comprobado con la cuenta de
 *   pruebas el 04/12/2026: un precio recurrente en Checkout no crea el cargo recurrente) y guarda la
 *   tarjeta en el cliente de ONVO. Después `startRecurring` crea el cargo recurrente con esa tarjeta
 *   y un periodo de prueba hasta el fin del mes pagado, para que ONVO cobre desde el segundo mes.
 */

export type OnvoSettings = Extract<PaymentGatewayConfig, { provider: 'onvo' }>
type Fetch = typeof fetch
type Json = Record<string, unknown>

const TIMEOUT_MS = 15_000
/** Tolerancia de la marca de tiempo de la firma (la misma que recomienda ONVO). */
export const ONVO_SIGNATURE_TOLERANCE_S = 300

/** Montos en la unidad menor de la moneda: ₡2 500,00 → 250000. */
export const toMinor = (amount: string) => Math.round(Number(amount) * 100)

/** Petición a la API de ONVO. Un error de ONVO se registra completo y al cliente le llega un 502 genérico. */
export function onvoRequest(settings: OnvoSettings, fetcher: Fetch = fetch) {
  return async <T = Json>(method: 'GET' | 'POST' | 'DELETE', path: string, body?: Json): Promise<T> => {
    let response: Response
    try {
      response = await fetcher(`${settings.apiUrl}${path}`, {
        method,
        headers: { Authorization: `Bearer ${settings.secretKey}`, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
    } catch (error) {
      logger.error('ONVO no respondió', { path, error })
      throw new HttpError(502, 'La pasarela de pago no respondió. Inténtelo de nuevo en unos minutos.', { code: 'gateway_unavailable' })
    }
    const text = await response.text()
    if (!response.ok) {
      logger.error('ONVO rechazó la petición', { path, status: response.status, body: text.slice(0, 500) })
      throw new HttpError(502, 'La pasarela de pago rechazó la operación. Inténtelo de nuevo o escríbanos.', { code: 'gateway_error' })
    }
    return (text ? JSON.parse(text) : {}) as T
  }
}

/** Precio recurrente mensual del producto en ONVO, creado una vez por modo y monto (caché en AgentProduct). */
async function recurringPrice(request: ReturnType<typeof onvoRequest>, settings: OnvoSettings, order: AgentOrder): Promise<string> {
  const product = await AgentProduct.findOne({ where: { kind: order.kind, code: order.productCode } })
  if (!product) throw new HttpError(404, 'Ese producto no está a la venta')
  const amount = toMinor(order.total)
  const key = `onvo:${settings.mode}:${amount}`
  const cached = product.providerPrices?.[key]
  if (cached) return cached
  const created = await request<{ id: string }>('POST', '/products', {
    name: product.name,
    description: `BVA · ${product.name} (mensual, IVA incluido)`,
    isActive: true,
  })
  const price = await request<{ id: string }>('POST', '/prices', {
    productId: created.id,
    unitAmount: amount,
    currency: order.currency,
    type: 'recurring',
    nickname: `${product.name} mensual`,
    recurring: { interval: 'month', intervalCount: 1 },
  })
  await product.update({ providerPrices: { ...(product.providerPrices ?? {}), [key]: price.id } })
  return price.id
}

/** Adónde vuelve el cliente: la misma pestaña de agentes, con la compra en la URL (como la simulada). */
function returnUrls(returnUrl: string, order: AgentOrder) {
  const success = new URL(returnUrl)
  success.searchParams.set('pago', String(order.id))
  return { redirectUrl: success.toString(), cancelUrl: returnUrl }
}

export function createOnvoGateway(settings: OnvoSettings, fetcher: Fetch = fetch): PaymentGateway {
  const request = onvoRequest(settings, fetcher)
  return {
    name: 'onvo',
    mode: settings.mode,
    async createCheckout(order, returnUrl): Promise<Checkout> {
      const lineItem = order.kind === 'extra_runs'
        ? { quantity: 1, unitAmount: toMinor(order.total), currency: order.currency, description: `Ejecuciones extra (${order.extraRuns}) · IVA incluido` }
        : { quantity: 1, priceId: await recurringPrice(request, settings, order), priceType: 'recurring' }
      const session = await request<{ id: string; url: string }>('POST', '/checkout/sessions/one-time-link', {
        lineItems: [lineItem],
        ...returnUrls(returnUrl, order),
        // SINPE Móvil no sirve para cargos recurrentes: solo en las compras únicas.
        paymentMethodTypes: order.kind === 'extra_runs' ? ['card', 'mobile_number'] : ['card'],
        metadata: { bvaOrderId: String(order.id), bvaTenantId: String(order.tenantId), bvaKind: order.kind },
      })
      if (!session?.id || !session?.url) throw new HttpError(502, 'La pasarela de pago no devolvió el enlace de pago.', { code: 'gateway_error' })
      return { providerRef: session.id, checkoutUrl: session.url }
    },
    /**
     * Deja de renovar al fin del periodo (ONVO no cobra el siguiente mes). Si el cobro recurrente aún
     * no existe en ONVO, no hay nada que avisar: `linkPendingRecurring` no lo crea mientras esté cancelada.
     */
    async cancelRecurring(providerRef) {
      if (isPendingRecurring(providerRef)) return
      await request('POST', `/subscriptions/${encodeURIComponent(providerRef)}`, { cancelAtPeriodEnd: true })
    },
    async resumeRecurring(providerRef) {
      if (isPendingRecurring(providerRef)) return
      await request('POST', `/subscriptions/${encodeURIComponent(providerRef)}`, { cancelAtPeriodEnd: false })
    },
    startRecurring: (sub) => startRecurring(request, settings, sub),
  }
}

const listOf = <T>(value: unknown): T[] =>
  Array.isArray(value) ? (value as T[]) : (((value as { data?: T[] } | null)?.data) ?? [])

/**
 * El primer mes se pagó en Checkout (ONVO lo cobra como pago único y guarda la tarjeta en su
 * cliente). Aquí se crea el cargo recurrente con esa tarjeta y un periodo de prueba hasta el fin del
 * mes pagado: ONVO no cobra al crearlo y cobra el segundo mes al terminar la prueba.
 * Crear un cargo recurrente no es idempotente en ONVO: antes se busca uno ya creado para esta suscripción.
 */
async function startRecurring(request: ReturnType<typeof onvoRequest>, settings: OnvoSettings, sub: AgentSubscription): Promise<string> {
  const customer = await PaymentCustomer.findOne({ where: { tenantId: sub.tenantId, provider: 'onvo', mode: settings.mode } })
  if (!customer) throw new Error('sin cliente de ONVO para la empresa')
  const customerId = encodeURIComponent(customer.providerRef)
  const bvaSubscriptionId = String(sub.id)

  const existing = listOf<{ id: string; status?: string; metadata?: Record<string, string> }>(
    await request('GET', `/subscriptions?customerId=${customerId}&limit=100`),
  ).find((s) => s.metadata?.bvaSubscriptionId === bvaSubscriptionId && s.status !== 'canceled')
  if (existing) return existing.id

  const card = listOf<{ id: string; type?: string; status?: string }>(await request('GET', `/customers/${customerId}/payment-methods`))
    .filter((m) => m.type === 'card' && m.status === 'active')
    .at(-1)
  if (!card) throw new Error('el cliente de ONVO no tiene una tarjeta activa guardada')

  const product = await AgentProduct.findOne({ where: { kind: sub.kind, code: sub.productCode } })
  const priceId = product?.providerPrices?.[`onvo:${settings.mode}:${toMinor(sub.total)}`]
  if (!priceId) throw new Error('falta el precio recurrente de ONVO del producto')

  const days = Math.max(1, Math.round((sub.currentPeriodEnd.getTime() - Date.now()) / 86_400_000))
  const created = await request<{ id: string }>('POST', '/subscriptions', {
    customerId: customer.providerRef,
    paymentMethodId: card.id,
    items: [{ priceId, quantity: 1 }],
    trialPeriodDays: Math.min(days, 365),
    description: `BVA · ${product!.name}`,
    metadata: { bvaSubscriptionId, bvaOrderId: String(sub.orderId), bvaTenantId: String(sub.tenantId) },
  })
  if (!created?.id) throw new Error('ONVO no devolvió el id del cargo recurrente')
  return created.id
}

/* ───────────── Webhook ───────────── */

/**
 * Verifica `X-Onvo-Signature: t=<unix>,v1=<hex>[,v1=<hex>]`: HMAC-SHA256 de `t.cuerpo` con el secreto
 * del webhook, comparado en tiempo constante. Durante una rotación pueden llegar dos v1.
 */
export function verifyOnvoSignature(raw: Buffer, header: string | undefined, secret: string, now = Date.now()): boolean {
  if (!header || header.length > 1000) return false
  const parts = header.split(',').map((p) => p.trim().split('=') as [string, string])
  const timestamp = parts.find(([k]) => k === 't')?.[1]
  const signatures = parts.filter(([k, v]) => k === 'v1' && /^[a-f0-9]{64}$/.test(v ?? '')).map(([, v]) => v)
  if (!timestamp || !/^\d{9,12}$/.test(timestamp) || !signatures.length) return false
  if (Math.abs(now / 1000 - Number(timestamp)) > ONVO_SIGNATURE_TOLERANCE_S) return false
  const expected = Buffer.from(createHmac('sha256', secret).update(`${timestamp}.`).update(raw).digest('hex'))
  return signatures.some((s) => timingSafeEqual(Buffer.from(s), expected))
}

const text = (value: unknown) => (typeof value === 'string' && value.length > 0 && value.length <= 200 ? value : undefined)

/**
 * Traduce un aviso de ONVO al formato de BVA. null = evento que BVA no usa (se responde 200 igual).
 * `payment_intent.*` se ignora: el primer cobro llega como `checkout_session.succeeded`, y un intento
 * fallido no es definitivo (la compra vence sola si nunca se paga).
 */
export function parseOnvoEvent(raw: Buffer): GatewayEvent | null {
  let event: Json
  try {
    event = JSON.parse(raw.toString('utf8')) as Json
  } catch {
    throw new HttpError(400, 'Aviso no válido')
  }
  const id = text(event.id)
  const type = text(event.type)
  const mode = event.mode === 'live' ? 'live' : event.mode === 'test' ? 'test' : null
  const object = (event.data as { object?: Json } | undefined)?.object
  const occurredAt = new Date(String(event.createdAt))
  if (!id || !type || !mode || !object || typeof object !== 'object' || Number.isNaN(occurredAt.getTime())) throw new HttpError(400, 'Aviso no válido')
  const base = { id, mode, occurredAt } as const
  switch (type) {
    case 'checkout_session.succeeded':
      return {
        ...base, type: 'checkout.paid', orderRef: text(object.id), subscriptionRef: text(object.subscriptionId),
        paymentRef: text(object.paymentIntentId), customerRef: text(object.customerId),
      }
    case 'subscription_renewal.succeeded':
      // El periodo de prueba (con el que empieza el cobro recurrente) queda como una renovación de 0: no es un mes nuevo.
      if (Number(object.total) === 0) return null
      return { ...base, type: 'renewal.paid', subscriptionRef: text(object.subscriptionId), paymentRef: text(object.paymentIntentId) ?? text(object.invoiceId) }
    case 'subscription_renewal.failed':
      return { ...base, type: 'renewal.failed', subscriptionRef: text(object.subscriptionId) }
    case 'refund.succeeded':
      return { ...base, type: 'payment.refunded', paymentRef: text(object.paymentIntentId) }
    case 'dispute.created':
      return { ...base, type: 'payment.disputed', paymentRef: text(object.paymentIntentId) }
    default:
      return null
  }
}
