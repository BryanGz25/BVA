import type { Request, Response } from 'express'
import { validated } from '../middlewares/validateRequest.js'
import { licensedCodes } from '../services/agentLicenses.js'
import { RESULT_AGENTS, agentMetrics, pendingFor } from '../services/agentResults.js'
import { remindNow, resolveFollowUps, settleAppointment } from '../services/agentFollowUps.js'
import { audited } from '../utils/audit.js'
import { entry, tenantActor } from '../utils/tenantData.js'
import type { followUpOutcomeSchema } from '../validators/agentRuns.js'

/*
 * Resultado de los agentes que le escriben a clientes (cobros, citas, ventas): cifras del mes y lo que
 * le toca a una persona. Los seguimientos los crea cada WhatsApp enviado (services/agentFollowUps).
 */

/** GET /api/agent-results/:code */
export async function getAgentResults(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const code = String(req.params.code ?? '')
  // Salarios y aguinaldos: solo owner y admin.
  const hidden = code === 'rrhh' && actor.role !== 'owner' && actor.role !== 'admin'
  if (hidden || !(RESULT_AGENTS as readonly string[]).includes(code) || !(await licensedCodes(actor.tenantId)).has(code)) {
    res.json({ metrics: [], pending: [] })
    return
  }
  // Al abrir la sección se ve lo último (pagos y confirmaciones de hace minutos).
  await resolveFollowUps(new Date(), actor.tenantId)
  const [metrics, pending] = await Promise.all([agentMetrics(actor.tenantId, code), actor.role === 'viewer' ? [] : pendingFor(actor.tenantId, code)])
  res.json({ metrics, pending })
}

/** POST /api/agent-follow-ups/:id/remind — otro recordatorio de cobro. */
export async function postRemind(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const id = String(req.params.id)
  // Primero el envío (sale a WhatsApp) y después la bitácora: el envío no se puede deshacer.
  const result = await remindNow(actor.tenantId, actor.userId, id)
  await audited(req, async () => ({ result: null, entry: entry(actor, 'agent_follow_up.remind', 'agent_follow_up', id, { mode: result.mode }) }))
  res.status(201).json(result)
}

/** POST /api/agent-follow-ups/:id/outcome { outcome: 'yes' | 'no' } — el cliente confirmó o canceló por teléfono. */
export async function postOutcome(req: Request, res: Response): Promise<void> {
  const actor = tenantActor(req)
  const id = String(req.params.id)
  const { outcome } = validated<typeof followUpOutcomeSchema>(res)
  await settleAppointment(actor.tenantId, id, outcome)
  await audited(req, async () => ({ result: null, entry: entry(actor, 'agent_follow_up.outcome', 'agent_follow_up', id, { outcome }) }))
  res.status(204).end()
}
