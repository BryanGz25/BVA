/** Licencias de agentes en el panel: precio, cupo, uso y alertas. Funciones puras. */
import { AGENT_OFFERS } from '../config/agents'
import type { DemoAgentLicense } from '../config/adminDemo'

/** Desde qué uso del cupo conviene ofrecer ejecuciones extra. */
export const USAGE_ALERT = 0.8

export type LicenseRow = DemoAgentLicense & { monthly: number; runs: number; usage: number; nearLimit: boolean }

export function licenseRows(list: readonly DemoAgentLicense[]): LicenseRow[] {
  return list.map((l) => {
    const offer = AGENT_OFFERS.find((a) => a.id === l.agent)
    const runs = offer?.runs ?? 0
    const usage = runs > 0 ? l.used / runs : 0
    return { ...l, monthly: offer?.monthly ?? 0, runs, usage, nearLimit: l.status === 'Activo' && usage >= USAGE_ALERT }
  })
}

/** Ingreso mensual de las licencias activas. */
export const licensesIncome = (rows: readonly LicenseRow[]) =>
  rows.filter((r) => r.status === 'Activo').reduce((sum, r) => sum + r.monthly, 0)
