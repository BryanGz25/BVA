/** Catálogo de agentes de IA: filtros, paquetes y su ahorro. Funciones puras. */
import { AGENT_OFFERS, type AgentOffer, type AgentPack, type AgentSector } from '../config/agents'

export type SectorFilter = AgentSector | 'todos'

export const agentsFor = (sector: SectorFilter, list: readonly AgentOffer[] = AGENT_OFFERS): AgentOffer[] =>
  sector === 'todos' ? [...list] : list.filter((a) => a.sectors.includes(sector))

/** Lo que costarían los agentes del paquete por separado. */
export const packSum = (pack: AgentPack, list: readonly AgentOffer[] = AGENT_OFFERS): number =>
  pack.agents.reduce((sum, id) => sum + (list.find((a) => a.id === id)?.monthly ?? 0), 0)

/** Ahorro del paquete en porcentaje entero (redondeado hacia abajo, para no prometer de más). */
export function packSavings(pack: AgentPack, list: readonly AgentOffer[] = AGENT_OFFERS): number {
  const sum = packSum(pack, list)
  return sum > 0 ? Math.floor(((sum - pack.price) / sum) * 100) : 0
}
