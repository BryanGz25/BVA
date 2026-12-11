import type { Request, Response } from 'express'
import { config } from '../config/env.js'
import { AgentOrder, AuditLog, Tenant } from '../models/index.js'
import { processGatewayEvent } from '../services/agentBilling.js'
import { gatewayNamed } from '../services/paymentGateway.js'
import { createOrder, orderView, setCancelAtPeriodEnd, startTrial, storeView, subscriptionView } from '../services/agentCommerce.js'
import { assertPaidUp } from '../middlewares/requireActiveSubscription.js'
import { auditContext } from '../utils/audit.js'
import { companyUser } from '../utils/companyUser.js'
import { HttpError } from '../utils/httpError.js'
import { validated } from '../middlewares/validateRequest.js'
import type { newOrderSchema, simulateSchema, trialSchema } from '../validators/agentStore.js'

/**
 * La empresa debe estar en prueba o activa, y al día con sus pagos, para comprar o probar.
 * Con un pago pendiente (en sus días de gracia) sigue trabajando, pero no contrata nada nuevo.
 */
async function sellableTenant(tenantId: string): Promise<void> {
  const tenant = await Tenant.findByPk(tenantId, { attributes: ['status'] })
  if (!tenant || !['trial', 'active'].includes(tenant.status)) throw new HttpError(403, 'Su cuenta no puede contratar agentes en este momento')
  await assertPaidUp(tenantId)
}

/** Adónde vuelve el cliente después de pagar: la pestaña de agentes de su panel. */
const returnUrl = () => `${config.corsOrigins[0]}/panel?tab=agentes`

/** GET /api/agent-store — catálogo con IVA, lo contratado, cupos, compras y pagos de la empresa. */
export async function getStore(req: Request, res: Response): Promise<void> {
  const user = companyUser(req)
  res.json(await storeView(user.tenantId))
}

/**
 * POST /api/agent-store/orders  { kind, code, agentCode?, quantity?, termsAccepted: true, termsVersion }
 * Crea la compra y devuelve el enlace de pago. La activación llega solo por el aviso de la pasarela.
 */
export async function postOrder(req: Request, res: Response): Promise<void> {
  const user = companyUser(req)
  const { kind, code, agentCode, quantity, termsVersion, provider } = validated<typeof newOrderSchema>(res)
  await sellableTenant(user.tenantId)

  const order = await createOrder({
    tenantId: user.tenantId,
    userId: user.id,
    kind,
    code,
    agentCode,
    quantity,
    termsVersion,
    returnUrl: returnUrl(),
    provider,
  })
  await AuditLog.record(auditContext(req), {
    action: 'agents.order.create',
    tenantId: user.tenantId,
    entityType: 'agent_order',
    entityId: order.id,
    metadata: { kind, code, agentCode: agentCode ?? null, total: order.total, provider: order.provider, termsVersion: order.termsVersion },
  })
  res.status(201).json({ order: orderView(order) })
}

/**
 * POST /api/agent-store/orders/:id/confirm — el cliente volvió de pagar (PayPal). El servidor le
 * pregunta a la pasarela por el pago y aplica lo que ella responda, por si el aviso aún no llegó.
 * Lo que diga el navegador no cuenta. Con una pasarela que no permite preguntar, solo devuelve la compra.
 */
export async function postConfirm(req: Request, res: Response): Promise<void> {
  const user = companyUser(req)
  const order = await AgentOrder.findOne({ where: { id: String(req.params.id), tenantId: user.tenantId } })
  if (!order) throw new HttpError(404, 'Compra no encontrada')
  const gateway = gatewayNamed(order.provider)
  if (order.status === 'pending' && gateway?.confirm && gateway.mode === order.mode) {
    for (const event of await gateway.confirm(order)) await processGatewayEvent(event, order.provider)
  }
  res.json({ order: orderView(await order.reload()) })
}

/** POST /api/agent-store/trial  { agentCode } — prueba gratuita (una por empresa). */
export async function postTrial(req: Request, res: Response): Promise<void> {
  const user = companyUser(req)
  const { agentCode } = validated<typeof trialSchema>(res)
  await sellableTenant(user.tenantId)
  const trial = await startTrial(user.tenantId, user.id, agentCode)
  await AuditLog.record(auditContext(req), { action: 'agents.trial.start', tenantId: user.tenantId, entityType: 'agent_trial', entityId: trial.id, metadata: { agentCode } })
  res.status(201).json({ trial: { agentCode: trial.agentCode, runs: trial.runs, endsAt: trial.endsAt } })
}

/** POST /api/agent-store/subscriptions/:id/cancel y /resume — dejar (o volver a) renovar. */
export const postCancel = (cancel: boolean) => async (req: Request, res: Response): Promise<void> => {
  const user = companyUser(req)
  const sub = await setCancelAtPeriodEnd(user.tenantId, String(req.params.id), cancel)
  await AuditLog.record(auditContext(req), {
    action: cancel ? 'agents.subscription.cancel' : 'agents.subscription.resume',
    tenantId: user.tenantId,
    entityType: 'agent_subscription',
    entityId: sub.id,
  })
  res.json({ subscription: subscriptionView(sub) })
}

/**
 * POST /api/agent-store/orders/:id/simulate  { outcome: 'paid' | 'failed' }
 * Solo con la pasarela simulada (desarrollo): genera el aviso que mandaría la pasarela y lo pasa
 * por el mismo procesamiento. Con ONVO esta ruta responde 404.
 */
export async function postSimulate(req: Request, res: Response): Promise<void> {
  const user = companyUser(req)
  const { outcome } = validated<typeof simulateSchema>(res)
  const order = await AgentOrder.findOne({ where: { id: String(req.params.id), tenantId: user.tenantId, provider: 'simulated' } })
  if (!order || !order.providerRef) throw new HttpError(404, 'Compra no encontrada')
  await processGatewayEvent(
    {
      id: `sim_${order.id}_${outcome}`,
      type: outcome === 'paid' ? 'checkout.paid' : 'checkout.failed',
      mode: 'test',
      orderRef: order.providerRef,
      paymentRef: `sim_pay_${order.id}`,
      occurredAt: new Date(),
    },
    'simulated',
  )
  res.json({ order: orderView((await order.reload())) })
}
