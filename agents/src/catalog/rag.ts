import { listOf, rows, unknownIds } from '../core/checks.js'
import { asObject, clip, s, text } from '../core/schema.js'
import type { AgentDefinition, CatalogItem } from '../core/types.js'
import { buscarCatalogo } from './tools.js'

/**
 * Agente 2: responde preguntas con la información de la empresa.
 * La recuperación hoy busca en el catálogo de productos y servicios; cuando exista una base de
 * documentos de la empresa, se agrega aquí otra herramienta de búsqueda.
 */
export const rag: AgentDefinition = {
  code: 'rag',
  slug: 'rag',
  name: 'Asistente conversacional',
  area: 'Toda la empresa',
  description: 'Responde preguntas sobre la empresa, sus productos y servicios, citando de dónde sale cada dato.',
  roles: ['owner', 'admin', 'agent'],
  inputExample: { pregunta: '¿Cuánto cuesta una limpieza dental y cuánto dura?' },
  parseInput(raw) {
    const body = asObject(raw)
    return { pregunta: text(body.pregunta, 'la pregunta', { max: 2_000, min: 3 }) }
  },
  summarize: (input) => clip(`Pregunta: ${input.pregunta}`),
  instructions: [
    'Tu tarea: responder la pregunta con información real de la empresa.',
    'Busca en el catálogo con buscar_catalogo (prueba con palabras clave cortas; si no hay resultados, busca con consulta null para ver todo).',
    'En fuentes pon el nombre exacto de cada producto o servicio que usaste. Responde solo con lo que encuentres.',
    'Si no encuentras la respuesta, dilo con amabilidad, entrega sinInformacion = true y fuentes vacía.',
  ].join('\n'),
  tools: [buscarCatalogo],
  requiredTools: ['buscar_catalogo'],
  output: s.object({
    respuesta: s.string(),
    fuentes: s.array(s.string('Nombre exacto del producto o servicio usado'), 'De dónde sale la respuesta'),
    sinInformacion: s.boolean(),
  }),
  verify(output, memory) {
    const fuentes = output.fuentes as string[]
    const invented = unknownIds(fuentes, rows<CatalogItem>(memory, 'buscar_catalogo').map((item) => item.name))
    if (invented.length) return [`Estas fuentes no salieron del catálogo: ${listOf(invented)}. Usa nombres exactos o quítalas.`]
    if (!output.sinInformacion && fuentes.length === 0) return ['Si respondes con datos, indica en fuentes de qué producto o servicio salen']
    return []
  },
  review: (output) => (output.sinInformacion ? 'No encontró la información en los datos de la empresa' : null),
}
