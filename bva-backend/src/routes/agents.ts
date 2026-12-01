import { Router } from 'express'
import rateLimit from 'express-rate-limit'
import { approveRun, listAgents, listRuns, runAgentHandler } from '../controllers/agentController.js'
import { createAgentToken, listAgentTokens, revokeAgentToken } from '../controllers/agentTokenController.js'
import { verifyAgentAuth } from '../middlewares/verifyAgentAuth.js'
import { requireRole } from '../middlewares/requireRole.js'

/** Cada ejecución gasta saldo del proveedor de IA: máximo 20 por minuto por empresa. */
const runLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req) => `tenant:${req.agentCaller?.tenantId ?? 'none'}`,
  message: { error: 'Demasiadas ejecuciones de agentes. Espera un minuto.' },
})

/** /api/agents — acepta la sesión del usuario (JWT) o un token de agente. */
export const agentRouter = Router()
agentRouter.use(verifyAgentAuth)
agentRouter.get('/', listAgents)
agentRouter.post('/rag/ask', runLimiter, (req, res) => {
  req.params.slug = 'rag'
  return runAgentHandler(req, res)
})
agentRouter.post('/:slug/run', runLimiter, runAgentHandler)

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
