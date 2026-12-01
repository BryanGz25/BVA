import { AGENTS, type AgentDefinition, type Role } from 'bva-agents'
import type { AgentCaller } from '../types/express.js'

export { isPlatformTenant } from './platformTenant.js'

/** ¿Puede esta credencial ejecutar el agente? Usuario: por rol (matriz de permisos). Token: por alcance. */
export const callerCanRun = (caller: AgentCaller, agent: AgentDefinition) =>
  caller.kind === 'user' ? agent.roles.includes(caller.role as Role) : caller.scopes.includes(agent.code)

/** Agentes que existen para esta empresa: los internos de BVA no aparecen para los clientes. */
export const agentsForTenant = (platform: boolean) => AGENTS.filter((agent) => platform || !agent.platformOnly)
