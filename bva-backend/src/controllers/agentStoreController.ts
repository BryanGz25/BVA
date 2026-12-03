import type { Request, Response } from 'express'
import { config } from '../config/env.js'
import { AgentOrder, AuditLog, Tenant } from '../models/index.js'
import { PRODUCT_KINDS, type ProductKind } from '../models/agentCommerce.js'
import { processGatewayEvent } from '../services/agentBilling.js'
import { createOrder, orderView, setCancelAtPeriodEnd, startTrial, storeView, subscriptionView } from '../services/agentCommerce.js'
import { assertPaidUp } from '../middlewares/requireActiveSubscription.js'
import { auditContext } from '../utils/audit.js'
import { companyUser } from '../utils/companyUser.js'
import { HttpError } from '../utils/httpError.js'
import { bodyOf } from '../utils/validate.js'

const CODE = /^[a-z0-9_]{1,40}$/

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
  const body = bodyOf(req)
  if (body.termsAccepted !== true) throw new HttpError(400, 'Debe aceptar las condiciones de contratación')
  const kind = String(body.kind ?? '') as ProductKind
  if (!(PRODUCT_KINDS as readonly string[]).includes(kind)) throw new HttpError(400, 'Tipo de producto no válido')
  const code = String(body.code ?? '')
  if (!CODE.test(code)) throw new HttpError(400, 'Producto no válido')
  const agentCode = body.agentCode === undefined ? undefined : String(body.agentCode)
  if (agentCode !== undefined && !CODE.test(agentCode)) throw new HttpError(400, 'Agente no válido')
  const quantity = body.quantity === undefined ? undefined : Number(body.quantity)
  await sellableTenant(user.tenantId)

  const order = await createOrder({
    tenantId: user.tenantId,
    userId: user.id,
    kind,
    code,
    agentCode,
    quantity,
    termsVersion: String(body.termsVersion ?? ''),
    returnUrl: returnUrl(),
  })
  await AuditLog.record(auditContext(req), {
    action: 'agents.order.create',
    tenantId: user.tenantId,
    entityType: 'agent_order',
    entityId: order.id,
    metadata: { kind, code, agentCode: agentCode ?? null, total: order.total, termsVersion: order.termsVersion },
  })
  res.status(201).json({ order: orderView(order) })
}

/** POST /api/agent-store/trial  { agentCode } — prueba gratuita (una por empresa). */
export async function postTrial(req: Request, res: Response): Promise<void> {
  const user = companyUser(req)
  const agentCode = String(bodyOf(req).agentCode ?? '')
  if (!CODE.test(agentCode)) throw new HttpError(400, 'Agente no válido')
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
  const outcome = bodyOf(req).outcome
  if (outcome !== 'paid' && outcome !== 'failed') throw new HttpError(400, 'Resultado no válido')
  if (!/^\d{1,19}$/.test(String(req.params.id))) throw new HttpError(404, 'Compra no encontrada')
  const order = await AgentOrder.findOne({ where: { id: req.params.id, tenantId: user.tenantId, provider: 'simulated' } })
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
