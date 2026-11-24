import { callWith, listOf, unknownIds } from '../core/checks.js'
import { asObject, clip, dateRange, optionalText, s } from '../core/schema.js'
import type { AgentDefinition, PropertyOccupancy, RunMemory } from '../core/types.js'
import { clima, ocupacion } from './tools.js'

type PropertyNote = { nombre: string; ocupacion: number; comentario: string }

const periodData = (memory: RunMemory) =>
  callWith<PropertyOccupancy[]>(memory, 'ocupacion', (a) => a.desde === memory.input.desde && a.hasta === memory.input.hasta)

/** Turismo: ocupación del periodo, huecos y promociones para llenarlos. */
export const reservas: AgentDefinition = {
  code: 'reservas',
  slug: 'bookings',
  name: 'Ocupación y reservas',
  area: 'Turismo',
  description: 'Analiza la ocupación por propiedad, encuentra los huecos y propone promociones según temporada y clima.',
  roles: ['owner', 'admin', 'agent'],
  inputExample: { desde: '2026-12-01', hasta: '2026-12-31', lugar: 'La Fortuna' },
  parseInput(raw) {
    const body = asObject(raw)
    dateRange(body.desde, body.hasta)
    return { desde: body.desde, hasta: body.hasta, lugar: optionalText(body.lugar, 'el lugar', { max: 80 }) }
  },
  summarize: (input) => clip(`Ocupación ${input.desde} a ${input.hasta}${input.lugar ? ` en ${input.lugar}` : ''}`),
  instructions: [
    'Tu tarea: revisar la ocupación con ocupacion usando EXACTAMENTE desde y hasta de la entrada, y proponer cómo llenar los huecos.',
    'Incluye en propiedades cada propiedad que devolvió la herramienta, con su nombre exacto.',
    'Si la entrada trae lugar y el rango empieza en los próximos 7 días, consulta clima para ajustar las promociones.',
    'Las promociones deben ser concretas (noches mínimas, descuento sugerido, a quién va dirigida) y no prometer nada que la entrada no indique.',
  ].join('\n'),
  tools: [ocupacion, clima],
  requiredTools: ['ocupacion'],
  output: s.object({
    resumen: s.string(),
    propiedades: s.array(s.object({ nombre: s.string(), ocupacion: s.number(), comentario: s.string() })),
    huecos: s.array(s.string()),
    promociones: s.array(s.object({ titulo: s.string(), detalle: s.string(), publico: s.string() })),
  }),
  verify(output, memory) {
    const data = periodData(memory)
    if (!data) return [`Consulta ocupacion con desde ${memory.input.desde} y hasta ${memory.input.hasta}`]
    const names = (output.propiedades as PropertyNote[]).map((p) => p.nombre)
    const invented = unknownIds(names, data.map((p) => p.name))
    const missing = data.map((p) => p.name).filter((name) => !names.includes(name))
    const problems: string[] = []
    if (invented.length) problems.push(`Estas propiedades no existen: ${listOf(invented)}`)
    if (missing.length) problems.push(`Faltan estas propiedades: ${listOf(missing)}`)
    return problems
  },
  finalize(output, memory) {
    const byName = new Map((periodData(memory) ?? []).map((p) => [p.name, p]))
    return {
      ...output,
      propiedades: (output.propiedades as PropertyNote[]).map((p) => ({ ...p, ocupacion: byName.get(p.nombre)?.occupancy ?? p.ocupacion })),
    }
  },
  review: () => null,
}
