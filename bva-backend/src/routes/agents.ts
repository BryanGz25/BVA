import { Router } from 'express'
import { approveRun, askRag, listAgents, listRuns, runAgentHandler } from '../controllers/agentController.js'
import { createAgentToken, listAgentTokens, revokeAgentToken } from '../controllers/agentTokenController.js'
import { verifyAgentAuth } from '../middlewares/verifyAgentAuth.js'
import { makeLimiter, type RateLimitStoreFactory } from '../middlewares/rateLimiters.js'
import { requireRole } from '../middlewares/requireRole.js'

/** /api/agents — acepta la sesión del usuario (JWT) o un token de agente. */
export function createAgentRouter(store?: RateLimitStoreFactory) {
  /** Cada ejecución gasta saldo del proveedor de IA: máximo 20 por minuto por empresa. */
  const runLimiter = makeLimiter(
    {
      name: 'agentRuns',
      windowMs: 60_000,
      limit: 20,
      keyGenerator: (req) => `tenant:${req.agentCaller?.tenantId ?? 'none'}`,
      message: { error: 'Demasiadas ejecuciones de agentes. Espera un minuto.' },
    },
    store,
  )
  const router = Router()
  router.use(verifyAgentAuth)
  router.get('/', listAgents)
  router.post('/rag/ask', runLimiter, askRag)
  router.post('/:slug/run', runLimiter, runAgentHandler)
  return router
}

/** /api/agent-runs — bitácora. Solo con sesión (va después de verifyToken). */
export const agentRunRouter = Router()
agentRunRouter.get('/', requireRole('owner', 'admin', 'agent', 'viewer'), listRuns)
agentRunRouter.post('/:id/approve', requireRole('owner', 'admin'), approveRun)

/** /api/agent-tokens — gestión de tokens desde la plataforma. Solo owner o admin con sesión. */
export const agentTokenRouter = Router()
agentTokenRouter.use(requireRole('owner', 'admin'))
agentTokenRouter.get('/', listAgentTokens)
agentTokenRouter.post('/', createAgentToken)
agentTokenRouter.delete('/:id', revokeAgentToken)
