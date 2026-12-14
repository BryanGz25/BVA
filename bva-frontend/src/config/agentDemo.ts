import {
  LucideBuilding2, LucideCalendarDays, LucideClipboardList, LucideGauge, LucideMessageCircle, LucideReceipt, LucideShieldCheck,
  LucideTruck, LucideUsers, LucideWallet, type LucideIcon,
} from '@lucide/angular'

/**
 * Los agentes de la demostración y sus casos. Los ids de los casos son los mismos que reconoce la API
 * (bva-backend/src/services/demoScenarios.ts): la página solo elige el caso, la entrada la pone el servidor.
 * Los textos visibles están en content/es.ts → agentDemo.
 */
export type DemoScenarioId =
  | 'atencion-precio' | 'atencion-queja' | 'facturas-correcta' | 'facturas-error' | 'contable-cierre' | 'rrhh-aguinaldo'
  | 'analista-mes' | 'cumplimiento-pacientes' | 'ventas-seguimiento' | 'reservas-ocupacion' | 'logistica-rutas' | 'seguimiento-clientes'

export type DemoAgentId =
  | 'atencion' | 'facturas' | 'contable' | 'rrhh' | 'analista' | 'cumplimiento' | 'ventas' | 'reservas' | 'logistica' | 'seguimiento'

export type DemoAgent = {
  id: DemoAgentId
  icon: LucideIcon
  /** Empresa ficticia con la que trabaja en la demo. */
  company: string
  scenarios: readonly DemoScenarioId[]
}

const CLINIC = 'Clínica Dental Sonrisa'
const DISTRIBUTOR = 'Distribuidora La Meseta'

export const DEMO_AGENTS: readonly DemoAgent[] = Object.freeze([
  { id: 'atencion', icon: LucideMessageCircle, company: CLINIC, scenarios: ['atencion-precio', 'atencion-queja'] },
  { id: 'facturas', icon: LucideReceipt, company: DISTRIBUTOR, scenarios: ['facturas-correcta', 'facturas-error'] },
  { id: 'contable', icon: LucideWallet, company: DISTRIBUTOR, scenarios: ['contable-cierre'] },
  { id: 'rrhh', icon: LucideUsers, company: DISTRIBUTOR, scenarios: ['rrhh-aguinaldo'] },
  { id: 'analista', icon: LucideGauge, company: CLINIC, scenarios: ['analista-mes'] },
  { id: 'cumplimiento', icon: LucideShieldCheck, company: CLINIC, scenarios: ['cumplimiento-pacientes'] },
  { id: 'ventas', icon: LucideClipboardList, company: CLINIC, scenarios: ['ventas-seguimiento'] },
  { id: 'reservas', icon: LucideCalendarDays, company: 'Cabinas Río Verde', scenarios: ['reservas-ocupacion'] },
  { id: 'logistica', icon: LucideTruck, company: DISTRIBUTOR, scenarios: ['logistica-rutas'] },
  { id: 'seguimiento', icon: LucideBuilding2, company: 'BVA Business Solutions', scenarios: ['seguimiento-clientes'] },
])

export const findDemoAgent = (id: string) => DEMO_AGENTS.find((agent) => agent.id === id)
/** El agente al que pertenece un caso. */
export const agentOfScenario = (scenario: string) => DEMO_AGENTS.find((agent) => agent.scenarios.includes(scenario as DemoScenarioId))
