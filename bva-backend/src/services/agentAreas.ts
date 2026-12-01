import type { UserArea } from '../models/User.js'

/**
 * Qué agentes ve un colaborador (rol `agent`) según su área. Los valores son el `area` de cada
 * agente del catálogo (paquete bva-agents). «Toda la empresa» (rag) lo ven todas las áreas.
 * Sin área o con «general» no se filtra: ve todo lo que su rol ya permite.
 */
const AGENT_AREAS_BY_USER_AREA: Record<Exclude<UserArea, 'general'>, readonly string[]> = {
  contabilidad: ['Contabilidad', 'Gerencia'],
  marketing: ['Marketing'],
  rrhh: ['Recursos humanos', 'Gobernanza'],
  ventas: ['Ventas', 'Atención al cliente', 'Marketing', 'Turismo'],
  operaciones: ['Operaciones', 'Logística', 'Turismo'],
  atencion: ['Atención al cliente', 'Turismo'],
}

const FOR_EVERYONE = new Set(['Toda la empresa'])

/** ¿Un usuario con este rol y área puede ver el agente de esta área del catálogo? */
export function areaAllowsAgent(role: string, userArea: UserArea | null | undefined, agentArea: string): boolean {
  if (role !== 'agent' || !userArea || userArea === 'general') return true
  return FOR_EVERYONE.has(agentArea) || AGENT_AREAS_BY_USER_AREA[userArea].includes(agentArea)
}
