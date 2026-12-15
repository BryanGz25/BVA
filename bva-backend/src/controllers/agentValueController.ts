import type { Request, Response } from 'express'
import { validatedQuery } from '../middlewares/validateRequest.js'
import { platformAgentValue, tenantAgentValue } from '../services/agentValue.js'
import { companyUser } from '../utils/companyUser.js'
import type { adminAgentValueSchema, agentValueSchema } from '../validators/agentValue.js'

/**
 * GET /api/agents/value?month=AAAA-MM — lo que logró cada agente de la empresa en el mes, contra el
 * mes anterior, y el precio de su licencia. Solo owner y admin; la empresa sale de la sesión.
 */
export async function getAgentValue(req: Request, res: Response): Promise<void> {
  const user = companyUser(req)
  const { month } = validatedQuery<typeof agentValueSchema>(res)
  res.json(await tenantAgentValue(user.tenantId, month ?? null))
}

/**
 * GET /api/admin/agents/value?month=&platform=&test= — valor, fiabilidad, costo de IA y margen por
 * empresa y agente, y licencias activas sin uso. Por defecto sin BVA ni empresas de prueba.
 */
export async function getPlatformAgentValue(_req: Request, res: Response): Promise<void> {
  const { month, platform, test } = validatedQuery<typeof adminAgentValueSchema>(res)
  res.json(await platformAgentValue(month ?? null, { excludePlatform: platform !== 'include', excludeTest: test !== 'include' }))
}
