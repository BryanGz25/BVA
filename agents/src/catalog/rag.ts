import { asObject, clip, s, text } from '../core/schema.js'
import type { AgentDefinition } from '../core/types.js'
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
    'Busca primero en el catálogo con buscar_catalogo. Responde solo con lo que encuentres.',
    'Si no encuentras la respuesta, dilo con amabilidad y entrega sinInformacion = true.',
  ].join('\n'),
  tools: [buscarCatalogo],
  output: s.object({
    respuesta: s.string(),
    fuentes: s.array(s.string('Nombre del producto o servicio usado'), 'De dónde sale la respuesta'),
    sinInformacion: s.boolean(),
  }),
  review: (output) => (output.sinInformacion ? 'No encontró la información en los datos de la empresa' : null),
}
