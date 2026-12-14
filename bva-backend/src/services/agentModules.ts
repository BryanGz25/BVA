import { TenantModule } from '../models/index.js'
import type { Id } from '../models/shared.js'
import type { ModuleKey } from '../config/modules.js'

/**
 * Qué módulo necesita cada agente para trabajar con datos de la empresa (`data`, basta uno de la
 * lista) y cuál necesita su acción real (`action`). Si falta, la sección del agente lo avisa y
 * enlaza al módulo; el agente se puede comprar igual.
 */
export type AgentNeeds = { data: readonly ModuleKey[]; action: ModuleKey | null }

const CATALOG: readonly ModuleKey[] = ['appointments', 'commerce']

export const AGENT_NEEDS: Readonly<Record<string, AgentNeeds>> = Object.freeze({
  citas: { data: ['appointments'], action: null },
  cobros: { data: ['commerce'], action: null },
  inventario: { data: ['commerce'], action: null },
  rag: { data: CATALOG, action: null },
  redes: { data: CATALOG, action: 'campaigns' },
  multimedia: { data: CATALOG, action: 'campaigns' },
  atencion: { data: CATALOG, action: 'crm' },
  facturas: { data: [], action: null },
  contable: { data: ['commerce'], action: null },
  analista: { data: ['commerce', 'crm', 'appointments'], action: null },
  rrhh: { data: ['appointments'], action: null },
  cumplimiento: { data: [], action: null },
  ventas: { data: ['crm'], action: 'crm' },
  reservas: { data: ['tourism'], action: 'campaigns' },
  logistica: { data: ['commerce'], action: null },
  seguimiento: { data: [], action: null },
})

/** Módulos habilitados de la empresa. */
export async function enabledModules(tenantId: Id): Promise<ModuleKey[]> {
  const rows = await TenantModule.findAll({ where: { tenantId, enabled: true }, attributes: ['moduleKey'] })
  return rows.map((row) => row.moduleKey as ModuleKey)
}

/** Lo que le falta a la empresa para usar el agente: módulos de datos (basta uno) y el de la acción. */
export function missingFor(code: string, modules: readonly string[]): { data: ModuleKey[]; action: ModuleKey | null } {
  const needs = AGENT_NEEDS[code] ?? { data: [], action: null }
  const hasData = needs.data.length === 0 || needs.data.some((key) => modules.includes(key))
  return {
    data: hasData ? [] : [...needs.data],
    action: needs.action && !modules.includes(needs.action) ? needs.action : null,
  }
}
