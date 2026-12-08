import { config } from '../config/env.js'
import type { AgentOrder, AgentSubscription, GatewayMode, GatewayName } from '../models/agentCommerce.js'
import { createOnvoGateway } from './onvo.js'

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
  /** Cliente de la pasarela que pagó (ONVO guarda ahí la tarjeta para los cobros siguientes). */
  customerRef?: string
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
  /** Deshace la cancelación antes de que termine el periodo: vuelve a renovar. */
  resumeRecurring(providerRef: string): Promise<void>
  /**
   * Pasarelas que cobran el primer mes como pago único (ONVO): crea el cobro recurrente desde el
   * mes siguiente y devuelve su id. Sin este método, el aviso de pago ya trae la suscripción.
   */
  startRecurring?(sub: AgentSubscription): Promise<string>
}

/** Referencia provisional de una suscripción cuyo cobro recurrente todavía no existe en la pasarela. */
export const pendingRecurringRef = (orderRef: string) => `${orderRef}_sub`
export const isPendingRecurring = (providerRef: string) => providerRef.endsWith('_sub')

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
  async resumeRecurring() {},
}

let override: PaymentGateway | null | undefined

/** Pasarela configurada; null = compra en línea deshabilitada. */
export function paymentGateway(): PaymentGateway | null {
  if (override !== undefined) return override
  const settings = config.payments.gateway
  if (!settings) return null
  return settings.provider === 'simulated' ? simulatedGateway : createOnvoGateway(settings)
}

/** Solo pruebas: fija la pasarela (undefined vuelve a la del entorno). */
export function setPaymentGatewayForTests(gateway: PaymentGateway | null | undefined): void {
  override = gateway
}
