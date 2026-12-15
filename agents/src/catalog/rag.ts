import { listOf, unknownIds } from '../core/checks.js'
import { asObject, clip, describeText, s, text } from '../core/schema.js'
import type { AgentDefinition } from '../core/types.js'
import { buscarCatalogo, catalogRows } from './tools.js'

/**
 * Agente 2: responde preguntas con la información de la empresa.
 *
 * ALCANCE ACTUAL: busca SOLO en el catálogo de productos y servicios (nombre, descripción, precio,
 * duración o existencias) mediante `buscar_catalogo`. No lee documentos, políticas, manuales ni
 * archivos: el puerto de datos (`AgentDataPort`) todavía no expone una base de documentos. Cuando
 * exista, se agrega aquí una herramienta `buscar_documentos` y su método en el puerto, filtrado por
 * empresa, y las fuentes podrán ser también títulos de documentos.
 */
export const rag: AgentDefinition = {
  code: 'rag',
  slug: 'rag',
  name: 'Asistente conversacional',
  area: 'Toda la empresa',
  description:
    'Responde preguntas sobre los productos y servicios del catálogo de la empresa (precios, duración, existencias), citando de dónde sale cada dato. Todavía no consulta documentos.',
  roles: ['owner', 'admin', 'agent'],
  inputExample: { pregunta: '¿Cuánto cuesta una limpieza dental y cuánto dura?' },
  parseInput(raw) {
    const body = asObject(raw)
    return { pregunta: text(body.pregunta, 'la pregunta', { max: 2_000, min: 3 }) }
  },
  summarize: (input) => clip(describeText('Pregunta sobre el catálogo', input.pregunta)),
  instructions: [
    'Tu tarea: responder la pregunta con información real de la empresa. Solo tienes el catálogo de productos y servicios; no tienes documentos, políticas ni manuales.',
    'Si la pregunta es sobre algo que no está en el catálogo (políticas, horarios de atención, garantías…), dilo y entrega sinInformacion = true.',
    'Busca en el catálogo con buscar_catalogo usando palabras clave cortas. Si responde coincidencias = false, lo que ves son los primeros del catálogo, no lo que se pidió.',
    'Si buscar_catalogo indica catalogoVacio = true, no des precios ni servicios: dilo y entrega sinInformacion = true.',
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
    const invented = unknownIds(fuentes, catalogRows(memory).map((item) => item.name))
    if (invented.length) return [`Estas fuentes no salieron del catálogo: ${listOf(invented)}. Usa nombres exactos o quítalas.`]
    if (!output.sinInformacion && fuentes.length === 0) return ['Si respondes con datos, indica en fuentes de qué producto o servicio salen']
    return []
  },
  review: (output) => (output.sinInformacion ? 'No encontró la información en los datos de la empresa' : null),
}
