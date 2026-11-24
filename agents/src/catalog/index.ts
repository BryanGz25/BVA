import type { AgentDefinition } from '../core/types.js'
import { facturas } from './facturas.js'
import { rag } from './rag.js'
import { multimedia } from './multimedia.js'
import { contable } from './contable.js'
import { rrhh } from './rrhh.js'
import { atencion } from './atencion.js'
import { analista } from './analista.js'
import { cumplimiento } from './cumplimiento.js'
import { redes } from './redes.js'

/** Los nueve agentes del anteproyecto, en el orden de la matriz de permisos. */
export const AGENTS: readonly AgentDefinition[] = Object.freeze([
  facturas,
  rag,
  multimedia,
  contable,
  rrhh,
  atencion,
  analista,
  cumplimiento,
  redes,
])

/** Busca un agente por su código (facturas) o por el segmento de la ruta (invoices). */
export const findAgent = (codeOrSlug: string): AgentDefinition | undefined =>
  AGENTS.find((agent) => agent.code === codeOrSlug || agent.slug === codeOrSlug)

export { facturas, rag, multimedia, contable, rrhh, atencion, analista, cumplimiento, redes }
