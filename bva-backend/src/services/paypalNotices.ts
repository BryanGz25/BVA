/**
 * Aplica un aviso de PayPal ya verificado. Los de los agentes pasan por el mismo procesamiento que los
 * de ONVO (`processGatewayEvent`); los del plan, por `planPayments`. Cada cobro se identifica por su
 * propio id (captura o venta), así que llegue por el aviso o por el regreso del cliente se aplica una vez.
 */
import { AgentSubscription } from '../models/index.js'
import type { GatewayMode } from '../models/agentCommerce.js'
import { processGatewayEvent, type EventResult } from './agentBilling.js'
import type { GatewayEvent } from './paymentGateway.js'
import { captureEvent, captureIfApproved, capturesOf, customIdOf, type PaypalCapture, type PaypalNotice, type PaypalOrder, type PaypalRequest } from './paypal.js'
import { applyPlanCapture, parsePlanRef, reversePlanPayment } from './planPayments.js'

/** Solo se tocan órdenes creadas por BVA: `agent:<compra>` o `plan:<suscripción>:<periodo>`. */
const OURS = /^(agent|plan):/

async function onCapture(capture: PaypalCapture, orderRef: string | undefined, mode: GatewayMode): Promise<EventResult> {
  if (parsePlanRef(capture.custom_id)) return applyPlanCapture(capture, mode)
  if (!OURS.test(capture.custom_id ?? '') || !orderRef) return 'ignored'
  const event = captureEvent(capture, orderRef, mode)
  return event ? processGatewayEvent(event, 'paypal') : 'ignored'
}

export async function applyPaypalNotice(notice: PaypalNotice, request: PaypalRequest, mode: GatewayMode): Promise<EventResult> {
  switch (notice.kind) {
    case 'event':
      return processGatewayEvent(notice.event, 'paypal')
    case 'approved': {
      // El cliente aprobó el pago: el servidor lo captura. Antes se confirma que la orden es de BVA.
      const found = await request<PaypalOrder>('GET', `/v2/checkout/orders/${encodeURIComponent(notice.orderId)}`)
      if (!OURS.test(customIdOf(found))) return 'ignored'
      const order = await captureIfApproved(request, notice.orderId)
      let result: EventResult = 'ignored'
      for (const capture of capturesOf(order)) {
        const applied = await onCapture({ ...capture, custom_id: capture.custom_id ?? customIdOf(order) }, notice.orderId, mode)
        if (applied === 'processed') result = 'processed'
      }
      return result
    }
    case 'capture':
      return onCapture(notice.capture, notice.capture.supplementary_data?.related_ids?.order_id, mode)
    case 'sale': {
      // El primer cobro de una suscripción la activa (compra); los siguientes la renuevan.
      const known = await AgentSubscription.findOne({ where: { provider: 'paypal', providerRef: notice.subscriptionRef }, attributes: ['id'] })
      const base = { id: `sale_${notice.saleId}`, mode, subscriptionRef: notice.subscriptionRef, paymentRef: notice.saleId, occurredAt: notice.occurredAt }
      const event: GatewayEvent = known ? { ...base, type: 'renewal.paid' } : { ...base, type: 'checkout.paid', orderRef: notice.subscriptionRef }
      return processGatewayEvent(event, 'paypal')
    }
    case 'reversal':
      if (await reversePlanPayment(notice.paymentRef, notice.id, notice.type, mode)) return 'processed'
      return processGatewayEvent({ id: notice.id, type: notice.type, mode, paymentRef: notice.paymentRef, occurredAt: notice.occurredAt }, 'paypal')
  }
}
