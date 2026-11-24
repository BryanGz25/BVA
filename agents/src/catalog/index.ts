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
import { citas } from './citas.js'
import { ventas } from './ventas.js'
import { inventario } from './inventario.js'
import { reservas } from './reservas.js'
import { logistica } from './logistica.js'
import { cobros } from './cobros.js'
import { seguimiento } from './seguimiento.js'

/**
 * Cartera de agentes. Los nueve primeros son los del anteproyecto (orden de la matriz de permisos);
 * los siguientes amplían la oferta por módulo (citas, CRM, comercio, turismo, logística, cobros)
 * y el último es interno de BVA.
 */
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
  citas,
  ventas,
  inventario,
  reservas,
  logistica,
  cobros,
  seguimiento,
])

/** Busca un agente por su código (facturas) o por el segmento de la ruta (invoices). */
export const findAgent = (codeOrSlug: string): AgentDefinition | undefined =>
  AGENTS.find((agent) => agent.code === codeOrSlug || agent.slug === codeOrSlug)

export { facturas, rag, multimedia, contable, rrhh, atencion, analista, cumplimiento, redes }
export { citas, ventas, inventario, reservas, logistica, cobros, seguimiento }
