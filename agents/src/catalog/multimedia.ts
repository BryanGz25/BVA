import { cleanHashtags } from '../core/checks.js'
import { asObject, clip, describeText, oneOf, optionalText, rejectImages, s, text } from '../core/schema.js'
import type { AgentDefinition } from '../core/types.js'
import { buscarCatalogo } from './tools.js'

const FORMATS = ['publicacion', 'video_corto', 'correo', 'banner'] as const

/**
 * Agente 3: prepara textos, guiones y la descripción de la imagen. DeepSeek no genera imágenes:
 * `promptImagen` queda listo para un generador de imágenes o para el diseñador.
 */
export const multimedia: AgentDefinition = {
  code: 'multimedia',
  slug: 'media',
  name: 'Generador de contenido multimedia',
  area: 'Marketing',
  description: 'Redacta el texto, el guion y la idea visual de una pieza de marketing con los productos reales de la empresa.',
  roles: ['owner', 'admin', 'agent'],
  inputExample: { objetivo: 'Promocionar el 2x1 en limpiezas dentales de diciembre', formato: 'video_corto', publico: 'Familias jóvenes' },
  parseInput(raw) {
    const body = asObject(raw)
    rejectImages(body, 'Describa en "objetivo" la imagen o el producto de referencia; el agente entrega promptImagen para otro generador.')
    return {
      objetivo: text(body.objetivo, 'el objetivo de la pieza', { max: 2_000, min: 5 }),
      formato: oneOf(body.formato, 'formato', FORMATS, 'publicacion'),
      publico: optionalText(body.publico, 'el público', { max: 300 }),
    }
  },
  summarize: (input) => clip(`${input.formato}: ${describeText('objetivo', input.objetivo)}`),
  instructions: [
    'Tu tarea: crear una pieza de marketing para el objetivo y formato indicados.',
    'Consulta el catálogo para usar nombres y precios reales; no prometas descuentos que no estén en la entrada.',
    'En video_corto escribe un guion por escenas de máximo 30 segundos; en otros formatos guion = null.',
    'promptImagen describe la imagen en español, sin texto dentro de la imagen. Máximo 10 hashtags.',
  ].join('\n'),
  tools: [buscarCatalogo],
  output: s.object({
    titulo: s.string(),
    texto: s.string('Texto principal de la pieza'),
    guion: s.nullableString(),
    llamadoAccion: s.string(),
    promptImagen: s.string(),
    hashtags: s.array(s.string()),
  }),
  verify(output, memory) {
    if (memory.input.formato === 'video_corto' && !String(output.guion ?? '').trim()) return ['El formato video_corto necesita guion por escenas']
    if (!String(output.texto).trim() || !String(output.titulo).trim()) return ['titulo y texto no pueden ir vacíos']
    return []
  },
  finalize: (output, memory) => ({
    ...output,
    guion: memory.input.formato === 'video_corto' ? output.guion : null,
    hashtags: cleanHashtags(output.hashtags),
  }),
  review: () => 'Contenido de marketing: requiere aprobación humana antes de publicarse',
}
