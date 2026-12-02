import type { Request, Response } from 'express'
import { Tenant } from '../models/index.js'
import { TenantModule } from '../models/platform.js'
import { isPlatformTenant } from '../services/agentAccess.js'
import { endLicenses, grantLicenses, isLicenseMonths, licensableCodes, listTenantLicenses } from '../services/agentLicenseService.js'
import { audited } from '../utils/audit.js'
import { HttpError } from '../utils/httpError.js'
import { bodyOf, boolean, idParam } from '../utils/validate.js'

async function findTenant(idValue: unknown): Promise<Tenant> {
  const tenant = await Tenant.findByPk(idParam(idValue, 'Empresa'))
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
  const body = bodyOf(req)
  const raw = body.agents
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new HttpError(400, 'Indique los agentes')
  const wanted = Object.entries(raw as Record<string, unknown>)
  const allowed = licensableCodes(isPlatformTenant(tenant))
  if (wanted.length === 0 || wanted.length > allowed.length) throw new HttpError(400, 'Indique los agentes')
  for (const [code, value] of wanted) {
    if (!allowed.includes(code)) throw new HttpError(400, `Agente no válido: ${code.slice(0, 40)}`)
    boolean(value, `Agente ${code}`)
  }
  const months = body.months === undefined ? null : body.months
  if (!isLicenseMonths(months)) throw new HttpError(400, 'Plazo: un entero de 1 a 36 meses, o null sin vencimiento')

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
