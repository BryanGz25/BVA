import express, { Router, type Request, type Response } from 'express'
import { getAgentSales, postCourtesy, postPause, postSimulateRenewal, putProduct } from '../controllers/adminAgentSalesController.js'
import { getStore, postCancel, postOrder, postSimulate, postTrial } from '../controllers/agentStoreController.js'
import { noStore } from '../middlewares/httpSecurity.js'
import { requireRole } from '../middlewares/requireRole.js'
import { HttpError } from '../utils/httpError.js'
import { validateBody, validateIds } from '../middlewares/validateRequest.js'
import * as storeV from '../validators/agentStore.js'

/** /api/agent-store — tienda de agentes de la empresa (va después de verifyToken). */
export const agentStoreRouter = validateIds(Router())
const managers = requireRole('owner', 'admin')
agentStoreRouter.get('/agent-store', requireRole('owner', 'admin', 'viewer'), getStore)
agentStoreRouter.post('/agent-store/orders', managers, validateBody(storeV.newOrderSchema), postOrder)
agentStoreRouter.post('/agent-store/orders/:id/simulate', managers, validateBody(storeV.simulateSchema), postSimulate)
agentStoreRouter.post('/agent-store/trial', managers, validateBody(storeV.trialSchema), postTrial)
agentStoreRouter.post('/agent-store/subscriptions/:id/cancel', managers, postCancel(true))
agentStoreRouter.post('/agent-store/subscriptions/:id/resume', managers, postCancel(false))

/** /api/admin/agent-sales — venta de agentes para el super administrador (va dentro de /admin). */
export const adminAgentSalesRouter = validateIds(Router())
adminAgentSalesRouter.get('/agent-sales', getAgentSales)
adminAgentSalesRouter.put('/agent-sales/products/:id', validateBody(storeV.productChangesSchema, storeV.productChangesOptions), putProduct)
adminAgentSalesRouter.post('/agent-sales/subscriptions/:id/pause', postPause(true))
adminAgentSalesRouter.post('/agent-sales/subscriptions/:id/resume', postPause(false))
adminAgentSalesRouter.post('/agent-sales/subscriptions/:id/simulate', validateBody(storeV.simulateSchema), postSimulateRenewal)
adminAgentSalesRouter.post('/agent-sales/courtesy', validateBody(storeV.courtesySchema), postCourtesy)

export const PAYMENT_WEBHOOK_PATH = '/api/webhooks/payments/:provider'

/**
 * Aviso de la pasarela. Va antes de CORS, CSRF y del lector de JSON: se autentica con la firma del
 * cuerpo original. ONVO responde 503 hasta verificar su formato con una cuenta de pruebas
 * (docs/pagos.md); así la pasarela reintenta y no se pierde ningún aviso.
 */
export function createPaymentWebhookRouter(limiter: express.RequestHandler) {
  const router = Router()
  router.post(PAYMENT_WEBHOOK_PATH, noStore, limiter, express.raw({ type: () => true, limit: '64kb' }), (req: Request, _res: Response) => {
    if (req.params.provider !== 'onvo') throw new HttpError(404, 'No encontrado')
    throw new HttpError(503, 'Webhook de ONVO pendiente de verificar')
  })
  return router
}
