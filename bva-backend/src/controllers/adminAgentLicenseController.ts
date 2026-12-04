import type { Request, Response } from 'express'
import { Tenant } from '../models/index.js'
import { TenantModule } from '../models/platform.js'
import { isPlatformTenant } from '../services/agentAccess.js'
import { assertLicensable, endLicenses, grantLicenses, listTenantLicenses } from '../services/agentLicenseService.js'
import { audited } from '../utils/audit.js'
import { HttpError } from '../utils/httpError.js'
import { validated } from '../middlewares/validateRequest.js'
import type { agentLicensesSchema } from '../validators/agentLicenses.js'

async function findTenant(id: unknown): Promise<Tenant> {
  const tenant = await Tenant.findByPk(String(id))
  if (!tenant) throw new HttpError(404, 'Empresa no encontrada')
  return tenant
}

/** Respuesta común: licencias por agente y si la empresa tiene encendido el módulo de agentes. */
async function licensesReply(tenant: Tenant) {
  const [licenses, modules] = await Promise.all([listTenantLicenses(tenant.id, isPlatformTenant(tenant)), TenantModule.enabledKeys(tenant.id)])
  return { licenses, moduleEnabled: modules.includes('ai_agents') }
}

/** GET /api/admin/tenants/:id/agent-licenses — qué agentes tiene con licencia la empresa y hasta cuándo. */
export async function getAgentLicenses(req: Request, res: Response): Promise<void> {
  res.json(await licensesReply(await findTenant(req.params.id)))
}

/**
 * PUT /api/admin/tenants/:id/agent-licenses  { agents: { facturas: true, rag: false }, months?: 12 | null }
 * Activa (o renueva con el nuevo plazo) y desactiva licencias. Lo que no se menciona no cambia.
 * `months` null o ausente = sin vencimiento. Queda en la bitácora con el antes y el después.
 */
export async function setAgentLicenses(req: Request, res: Response): Promise<void> {
  const tenant = await findTenant(req.params.id)
  const { agents: wanted, months } = validated<typeof agentLicensesSchema>(res)
  assertLicensable(wanted.map(([code]) => code), isPlatformTenant(tenant))

  const grant = wanted.filter(([, on]) => on === true).map(([code]) => code)
  const end = wanted.filter(([, on]) => on === false).map(([code]) => code)
  const before = (await listTenantLicenses(tenant.id, isPlatformTenant(tenant))).filter((l) => l.licensed).map((l) => l.code)

  await audited(req, async (transaction) => {
    const now = new Date()
    if (grant.length) await grantLicenses(tenant.id, grant, months, transaction, now)
    if (end.length) await endLicenses(tenant.id, end, transaction, now)
    return {
      result: null,
      entry: { action: 'tenant.agent_licenses.update', tenantId: tenant.id, entityType: 'tenant', entityId: tenant.id, metadata: { before, grant, end, months } },
    }
  })
  res.json(await licensesReply(tenant))
}
