import { Router } from 'express'
import { approveRun, askRag, getCatalogStatus, getReliability, listAgents, listRuns, runAgentHandler } from '../controllers/agentController.js'
import { createAgentToken, listAgentTokens, revokeAgentToken } from '../controllers/agentTokenController.js'
import { getRunActions, listSupplierInvoices, postRunAction, reviewSupplierInvoice, uploadSupplierXml } from '../controllers/agentWorkController.js'
import { listSchedules, todayActivity, updateSchedule } from '../controllers/agentScheduleController.js'
import { getAgentResults, postOutcome, postRemind } from '../controllers/agentResultsController.js'
import { getAgentValue } from '../controllers/agentValueController.js'
import { agentValueSchema } from '../validators/agentValue.js'
import { verifyAgentAuth } from '../middlewares/verifyAgentAuth.js'
import { makeLimiter, type RateLimitStoreFactory } from '../middlewares/rateLimiters.js'
import { requireRole } from '../middlewares/requireRole.js'
import { validateBody, validateIds, validateQuery } from '../middlewares/validateRequest.js'
import { agentInputSchema, newAgentTokenSchema } from '../validators/agents.js'
import { agentScheduleSchema, followUpOutcomeSchema, reliabilitySchema, runActionSchema, runListSchema, supplierInvoiceListSchema, supplierInvoiceReviewSchema, supplierXmlSchema } from '../validators/agentRuns.js'

/** /api/agents — acepta la sesión del usuario (JWT) o un token de agente. */
export function createAgentRouter(store?: RateLimitStoreFactory) {
  /** Cada ejecución gasta saldo del proveedor de IA: máximo 20 por minuto por empresa. */
  const runLimiter = makeLimiter(
    {
      name: 'agentRuns',
      windowMs: 60_000,
      limit: 20,
      keyGenerator: (req) => `tenant:${req.agentCaller?.tenantId ?? 'none'}`,
      message: { error: 'Demasiadas ejecuciones de agentes. Espere un minuto.' },
    },
    store,
  )
  const router = Router()
  router.use(verifyAgentAuth)
  router.get('/', listAgents)
  router.get('/catalog-status', getCatalogStatus)
  // Valor del mes por agente: solo con sesión de owner o admin (un token de agente no tiene `req.user`).
  router.get('/value', requireRole('owner', 'admin'), validateQuery(agentValueSchema), getAgentValue)
  router.post('/rag/ask', runLimiter, validateBody(agentInputSchema), askRag)
  router.post('/:slug/run', runLimiter, validateBody(agentInputSchema), runAgentHandler)
  return router
}

/** /api/agent-runs — bitácora. Solo con sesión (va después de verifyToken). */
export const agentRunRouter = validateIds(Router())
agentRunRouter.get('/', requireRole('owner', 'admin', 'agent', 'viewer'), validateQuery(runListSchema), listRuns)
agentRunRouter.get('/reliability', requireRole('owner', 'admin', 'viewer'), validateQuery(reliabilitySchema), getReliability)
agentRunRouter.post('/:id/approve', requireRole('owner', 'admin'), approveRun)
// Acciones reales con el resultado: el servicio revisa qué rol puede cada una (WhatsApp, también el colaborador).
agentRunRouter.get('/:id/actions', requireRole('owner', 'admin', 'agent'), getRunActions)
agentRunRouter.post('/:id/actions', requireRole('owner', 'admin', 'agent'), validateBody(runActionSchema), postRunAction)

/** /api/supplier-invoices — facturas de proveedores que registró el agente de facturas. */
export const supplierInvoiceRouter = validateIds(Router())
supplierInvoiceRouter.get('/', requireRole('owner', 'admin', 'viewer'), validateQuery(supplierInvoiceListSchema), listSupplierInvoices)
supplierInvoiceRouter.post('/xml', requireRole('owner', 'admin'), validateBody(supplierXmlSchema), uploadSupplierXml)
supplierInvoiceRouter.patch('/:id', requireRole('owner', 'admin'), validateBody(supplierInvoiceReviewSchema), reviewSupplierInvoice)

/** /api/agent-tokens — gestión de tokens desde la plataforma. Solo owner o admin con sesión. */
export const agentTokenRouter = validateIds(Router())
agentTokenRouter.use(requireRole('owner', 'admin'))
agentTokenRouter.get('/', listAgentTokens)
agentTokenRouter.post('/', validateBody(newAgentTokenSchema), createAgentToken)
agentTokenRouter.delete('/:id', revokeAgentToken)

/** /api/agent-schedules — trabajo automático de los agentes. Verlo: todos; cambiarlo: owner o admin. */
export const agentScheduleRouter = Router()
agentScheduleRouter.get('/', requireRole('owner', 'admin', 'agent', 'viewer'), listSchedules)
agentScheduleRouter.get('/activity', requireRole('owner', 'admin', 'agent', 'viewer'), todayActivity)
agentScheduleRouter.patch('/:code', requireRole('owner', 'admin'), validateBody(agentScheduleSchema), updateSchedule)

/** /api/agent-results/:code — resultado del mes del agente y lo pendiente para una persona. */
export const agentResultsRouter = Router()
agentResultsRouter.get('/:code', requireRole('owner', 'admin', 'agent', 'viewer'), getAgentResults)

/** /api/agent-follow-ups — lo que hace una persona con un seguimiento (recordar, anotar respuesta). */
export const agentFollowUpRouter = validateIds(Router())
agentFollowUpRouter.post('/:id/remind', requireRole('owner', 'admin', 'agent'), postRemind)
agentFollowUpRouter.post('/:id/outcome', requireRole('owner', 'admin', 'agent'), validateBody(followUpOutcomeSchema), postOutcome)
