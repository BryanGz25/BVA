import { config } from '../config/env.js'
import type { PaymentGatewayConfig } from '../config/payments.js'
import type { AgentOrder, GatewayMode, GatewayName } from '../models/agentCommerce.js'
import { HttpError } from '../utils/httpError.js'

/**
 * Avisos de la pasarela, ya traducidos a un formato propio. Solo estos cambian el estado de una
 * compra: la redirección del navegador al volver del pago nunca activa nada.
 */
export type GatewayEventType =
  | 'checkout.paid'
  | 'checkout.failed'
  | 'renewal.paid'
  | 'renewal.failed'
  | 'payment.refunded'
  | 'payment.disputed'
  | 'subscription.cancelled'

export type GatewayEvent = {
  /** Id único del aviso en la pasarela: un aviso repetido no se procesa dos veces. */
  id: string
  type: GatewayEventType
  mode: GatewayMode
  /** Referencia de la compra (checkout) o de la suscripción (renovaciones y cancelación). */
  orderRef?: string
  subscriptionRef?: string
  /** Id del intento de pago, para no registrar el mismo cobro dos veces. */
  paymentRef?: string
  occurredAt: Date
}

export type Checkout = { providerRef: string; checkoutUrl: string; paymentRef?: string }

export interface PaymentGateway {
  readonly name: GatewayName
  readonly mode: GatewayMode
  /** Crea el cobro en la pasarela y devuelve adónde mandar al cliente. */
  createCheckout(order: AgentOrder, returnUrl: string): Promise<Checkout>
  /** Pide a la pasarela que no vuelva a cobrar (la suscripción sigue hasta fin de periodo). */
  cancelRecurring(providerRef: string): Promise<void>
}

/**
 * Pasarela de prueba: no cobra nada. El «pago» se aprueba o rechaza desde el panel (solo en
 * desarrollo) y pasa por el mismo procesamiento de avisos que una pasarela real.
 */
export const simulatedGateway: PaymentGateway = {
  name: 'simulated',
  mode: 'test',
  async createCheckout(order, returnUrl) {
    const url = new URL(returnUrl)
    url.searchParams.set('pago', String(order.id))
    return { providerRef: `sim_ord_${order.id}`, checkoutUrl: url.toString() }
  },
  async cancelRecurring() {},
}

/**
 * ONVO Pay. Su documentación no deja claros los campos del cliente, las rutas de consulta ni el
 * formato del webhook (ver docs/pagos.md): hasta probarlo con una cuenta de pruebas real, la
 * compra responde 503 en vez de adivinar. Nada se activa sin un cobro verificado.
 */
function onvoGateway(settings: Extract<PaymentGatewayConfig, { provider: 'onvo' }>): PaymentGateway {
  const pending = () =>
    new HttpError(503, 'La compra en línea con ONVO aún no está habilitada. Escríbanos y la activamos a mano.', { code: 'gateway_pending' })
  return {
    name: 'onvo',
    mode: settings.mode,
    async createCheckout() {
      throw pending()
    },
    async cancelRecurring() {
      throw pending()
    },
  }
}

let override: PaymentGateway | null | undefined

/** Pasarela configurada; null = compra en línea deshabilitada. */
export function paymentGateway(): PaymentGateway | null {
  if (override !== undefined) return override
  const settings = config.payments.gateway
  if (!settings) return null
  return settings.provider === 'simulated' ? simulatedGateway : onvoGateway(settings)
}

/** Solo pruebas: fija la pasarela (undefined vuelve a la del entorno). */
export function setPaymentGatewayForTests(gateway: PaymentGateway | null | undefined): void {
  override = gateway
}
