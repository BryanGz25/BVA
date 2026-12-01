/**
 * Catálogo comercial de agentes de IA (membresía aparte de las páginas). Los datos salen de
 * docs/agentes/Cartera_y_precios_agentes_BVA.md (rama de Víctor). Son precios PROPUESTOS en
 * colones, IVA no incluido: al confirmarlos, cambiarlos solo aquí. Los textos visibles de cada
 * agente están en content/es.ts → agents.items.
 */
export const AGENT_SECTORS = ['salud', 'comercio', 'logistica', 'turismo', 'servicios', 'administracion'] as const
export type AgentSector = (typeof AGENT_SECTORS)[number]

export type AgentOffer = {
  id: string
  /** Licencia mensual por empresa. */
  monthly: number
  /** Ejecuciones incluidas al mes. */
  runs: number
  sectors: readonly AgentSector[]
}

export const AGENT_OFFERS: readonly AgentOffer[] = Object.freeze([
  { id: 'atencion', monthly: 24_900, runs: 3_000, sectors: ['salud', 'turismo', 'servicios'] },
  { id: 'rag', monthly: 14_900, runs: 2_000, sectors: ['salud'] },
  { id: 'citas', monthly: 14_900, runs: 90, sectors: ['salud'] },
  { id: 'reservas', monthly: 14_900, runs: 60, sectors: ['turismo'] },
  { id: 'ventas', monthly: 14_900, runs: 90, sectors: ['servicios'] },
  { id: 'cobros', monthly: 14_900, runs: 60, sectors: ['comercio', 'logistica', 'servicios'] },
  { id: 'inventario', monthly: 14_900, runs: 90, sectors: ['comercio', 'logistica'] },
  { id: 'logistica', monthly: 24_900, runs: 90, sectors: ['logistica'] },
  { id: 'facturas', monthly: 19_900, runs: 500, sectors: ['comercio', 'logistica', 'administracion'] },
  { id: 'contable', monthly: 17_900, runs: 60, sectors: ['comercio', 'administracion'] },
  { id: 'analista', monthly: 19_900, runs: 100, sectors: ['servicios', 'administracion'] },
  { id: 'rrhh', monthly: 12_900, runs: 100, sectors: ['administracion'] },
  { id: 'cumplimiento', monthly: 12_900, runs: 50, sectors: ['salud', 'administracion'] },
  { id: 'redes', monthly: 14_900, runs: 60, sectors: ['salud', 'turismo'] },
  { id: 'multimedia', monthly: 14_900, runs: 100, sectors: ['turismo'] },
])

export type AgentPack = { id: string; agents: readonly string[]; price: number; sector?: AgentSector }

export const AGENT_PACKS: readonly AgentPack[] = Object.freeze([
  { id: 'salud', sector: 'salud', agents: ['citas', 'atencion', 'rag', 'redes'], price: 52_900 },
  { id: 'comercio', sector: 'comercio', agents: ['inventario', 'cobros', 'contable', 'facturas'], price: 49_900 },
  { id: 'logistica', sector: 'logistica', agents: ['logistica', 'cobros', 'inventario', 'facturas'], price: 54_900 },
  { id: 'turismo', sector: 'turismo', agents: ['reservas', 'atencion', 'redes', 'multimedia'], price: 52_900 },
  { id: 'servicios', sector: 'servicios', agents: ['ventas', 'cobros', 'analista', 'atencion'], price: 54_900 },
  { id: 'administracion', sector: 'administracion', agents: ['facturas', 'contable', 'rrhh', 'cumplimiento', 'analista'], price: 59_900 },
  { id: 'todo', agents: AGENT_OFFERS.map((a) => a.id), price: 149_900 },
])

/** Precio de 100 ejecuciones extra en cualquier agente. */
export const EXTRA_RUNS_PRICE = 2_900
