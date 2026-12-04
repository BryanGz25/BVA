/** Reglas de los tokens de agente que dependen de la empresa y del rol de quien lo crea. */
import { findAgent, type Role } from 'bva-agents'
import { HttpError } from '../utils/httpError.js'

/**
 * Cada agente del token debe existir para esta empresa (los internos, solo para BVA) y quien crea
 * el token debe poder ejecutarlo: nadie entrega a un token más permisos de los que tiene.
 */
export function assertTokenScopes(scopes: string[], role: string, platform: boolean) {
  for (const code of scopes) {
    const agent = findAgent(code)
    if (!agent || agent.code !== code || (agent.platformOnly && !platform)) throw new HttpError(400, `Agente no válido: ${code.slice(0, 40)}`)
    if (!agent.roles.includes(role as Role)) throw new HttpError(403, `Su rol no puede ejecutar el agente ${code}`)
  }
}
