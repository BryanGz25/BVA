import type { Transaction } from 'sequelize'
import { AGENTS } from 'bva-agents'
import { Agent, AgentLicense } from '../models/index.js'
import type { Id } from '../models/shared.js'
import { HttpError } from '../utils/httpError.js'

/** Vista de la licencia de un agente para una empresa (lo que ve el super administrador). */
export type LicenseView = {
  code: string
  name: string
  area: string
  licensed: boolean
  activeFrom: Date | null
  activeUntil: Date | null
}

/** Vencimiento a `months` meses desde `now`; null = sin vencimiento. */
export const licenseEnd = (now: Date, months: number | null): Date | null =>
  months === null ? null : new Date(new Date(now).setUTCMonth(now.getUTCMonth() + months))

/** ¿Es un plazo válido? null (sin vencimiento) o un entero de 1 a 36 meses. */
export const isLicenseMonths = (value: unknown): value is number | null =>
  value === null || (typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 36)

/** Códigos de agente que puede tener la empresa: los internos de BVA solo para la empresa de BVA. */
export const licensableCodes = (platform: boolean): string[] => AGENTS.filter((a) => platform || !a.platformOnly).map((a) => a.code)

/** Los agentes pedidos deben poder licenciarse para esta empresa (los internos, solo para BVA). */
export function assertLicensable(codes: string[], platform: boolean) {
  const allowed = licensableCodes(platform)
  if (codes.length > allowed.length) throw new HttpError(400, 'Indique los agentes')
  const unknown = codes.find((code) => !allowed.includes(code))
  if (unknown) throw new HttpError(400, `Agente no válido: ${unknown.slice(0, 40)}`)
}

/** Licencias vigentes de la empresa, por código de agente. */
async function activeByCode(tenantId: Id, now: Date, transaction?: Transaction): Promise<Map<string, AgentLicense>> {
  const rows = await AgentLicense.findAll({
    where: { tenantId, ...AgentLicense.activeAt(now) },
    include: [{ model: Agent, attributes: ['code'] }],
    order: [['id', 'DESC']],
    transaction,
  })
  const map = new Map<string, AgentLicense>()
  for (const row of rows) {
    const code = (row as unknown as { Agent: { code: string } }).Agent.code
    if (!map.has(code)) map.set(code, row)
  }
  return map
}

/** Estado de cada agente del catálogo para una empresa: con o sin licencia y su vigencia. */
export async function listTenantLicenses(tenantId: Id, platform: boolean, now = new Date()): Promise<LicenseView[]> {
  const active = await activeByCode(tenantId, now)
  return AGENTS.filter((a) => platform || !a.platformOnly).map((agent) => {
    const license = active.get(agent.code)
    return {
      code: agent.code,
      name: agent.name,
      area: agent.area,
      licensed: Boolean(license),
      activeFrom: license?.activeFrom ?? null,
      activeUntil: license?.activeUntil ?? null,
    }
  })
}

/**
 * Activa (o renueva) la licencia de cada agente. Si ya hay una vigente, toma el nuevo vencimiento
 * en vez de duplicarse. Es la misma lógica que usa `npm run agents:license`.
 */
export async function grantLicenses(tenantId: Id, codes: readonly string[], months: number | null, transaction?: Transaction, now = new Date()): Promise<void> {
  const activeUntil = licenseEnd(now, months)
  const active = await activeByCode(tenantId, now, transaction)
  for (const code of codes) {
    const agent = await Agent.findOne({ where: { code }, transaction })
    if (!agent) throw new Error(`No existe el agente ${code}`)
    const current = active.get(code)
    if (current) await current.update({ activeUntil }, { transaction })
    else await AgentLicense.create({ tenantId, agentId: agent.id, activeFrom: now, activeUntil }, { transaction })
  }
}

/**
 * Pone fin a la licencia vigente de cada agente. No se borra: queda el historial con su fecha de fin.
 */
export async function endLicenses(tenantId: Id, codes: readonly string[], transaction?: Transaction, now = new Date()): Promise<void> {
  const active = await activeByCode(tenantId, now, transaction)
  for (const code of codes) {
    const current = active.get(code)
    if (!current) continue
    // La fecha de fin debe ser posterior al inicio (validación del modelo), aunque se haya creado hace un instante.
    const end = new Date(Math.max(now.getTime(), current.activeFrom.getTime() + 1))
    await current.update({ activeUntil: end }, { transaction })
  }
}
