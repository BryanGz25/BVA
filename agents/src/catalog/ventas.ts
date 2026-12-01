import { duplicates, listOf, rows, unknownIds } from '../core/checks.js'
import { asObject, clip, integer, s } from '../core/schema.js'
import type { AgentDefinition, StaleLead } from '../core/types.js'
import { buscarCatalogo, prospectosEstancados } from './tools.js'

type FollowUp = { prospectoId: string; nombre: string; prioridad: string; siguientePaso: string; mensaje: string }

/** Seguimiento de prospectos: prioriza los que se están enfriando y redacta el siguiente mensaje. */
export const ventas: AgentDefinition = {
  code: 'ventas',
  slug: 'sales',
  name: 'Seguimiento de prospectos',
  area: 'Ventas',
  description: 'Encuentra prospectos sin movimiento, los prioriza por valor y etapa, y redacta el mensaje de seguimiento.',
  roles: ['owner', 'admin', 'agent'],
  inputExample: { diasSinMovimiento: 7, limite: 10 },
  parseInput(raw) {
    const body = asObject(raw)
    return {
      diasSinMovimiento: integer(body.diasSinMovimiento, 'diasSinMovimiento', 1, 180, 7),
      limite: integer(body.limite, 'limite', 1, 30, 10),
    }
  },
  summarize: (input) => clip(`Prospectos sin movimiento hace ${input.diasSinMovimiento}+ días (máx. ${input.limite})`),
  instructions: [
    'Tu tarea: revisar los prospectos con prospectos_estancados usando dias = diasSinMovimiento y limite de la entrada.',
    'Incluye a todos los prospectos que devolvió la herramienta, una sola vez cada uno, con el id tal como viene.',
    'Prioridad alta: qualified o de mayor valor estimado; baja: los que llevan mucho tiempo sin respuesta y poco valor.',
    'Para cada uno propone el siguiente paso concreto y un mensaje corto y humano (sin presión). Usa buscar_catalogo si mencionas un producto o servicio.',
    'Si no tiene correo ni teléfono, el siguiente paso es conseguir el contacto.',
  ].join('\n'),
  tools: [prospectosEstancados, buscarCatalogo],
  requiredTools: ['prospectos_estancados'],
  output: s.object({
    seguimientos: s.array(
      s.object({
        prospectoId: s.string(),
        nombre: s.string(),
        prioridad: s.enum(['alta', 'media', 'baja']),
        siguientePaso: s.string(),
        mensaje: s.string(),
      }),
    ),
    resumen: s.string(),
  }),
  verify(output, memory) {
    const leads = rows<StaleLead>(memory, 'prospectos_estancados')
    const ids = (output.seguimientos as FollowUp[]).map((f) => f.prospectoId)
    const problems: string[] = []
    const invented = unknownIds(ids, leads.map((l) => l.id))
    if (invented.length) problems.push(`Estos prospectos no existen: ${listOf(invented)}`)
    const repeated = duplicates(ids)
    if (repeated.length) problems.push(`Prospectos repetidos: ${listOf(repeated)}`)
    const missing = [...new Set(leads.map((l) => l.id))].filter((id) => !ids.includes(id))
    if (missing.length) problems.push(`Faltan estos prospectos: ${listOf(missing)}`)
    return problems
  },
  finalize(output, memory) {
    const byId = new Map(rows<StaleLead>(memory, 'prospectos_estancados').map((l) => [l.id, l]))
    const order = { alta: 0, media: 1, baja: 2 } as Record<string, number>
    return {
      ...output,
      seguimientos: (output.seguimientos as FollowUp[])
        .map((f) => ({ ...f, nombre: byId.get(f.prospectoId)?.fullName ?? f.nombre }))
        .sort((a, b) => order[a.prioridad] - order[b.prioridad]),
    }
  },
  review: () => null,
}
