import { asObject, clip, integer, listOf, oneOf, s, text } from '../core/schema.js'
import type { AgentDefinition } from '../core/types.js'
import { buscarCatalogo } from './tools.js'

const NETWORKS = ['facebook', 'instagram', 'linkedin', 'tiktok', 'x'] as const
const TONES = ['cercano', 'profesional', 'divertido'] as const

/** Agente 9: prepara borradores de publicaciones. Nunca publica: todo pasa por aprobación humana. */
export const redes: AgentDefinition = {
  code: 'redes',
  slug: 'social',
  name: 'Agente de redes sociales',
  area: 'Marketing',
  description: 'Prepara borradores de publicaciones por red social con horario sugerido, listos para aprobar.',
  roles: ['owner', 'admin', 'agent'],
  inputExample: { tema: 'Lanzamiento del servicio de blanqueamiento', redes: ['facebook', 'instagram'], tono: 'cercano', cantidad: 3 },
  parseInput(raw) {
    const body = asObject(raw)
    return {
      tema: text(body.tema, 'el tema', { max: 2_000, min: 3 }),
      redes: listOf(body.redes, 'redes', NETWORKS, ['facebook', 'instagram']),
      tono: oneOf(body.tono, 'tono', TONES, 'cercano'),
      cantidad: integer(body.cantidad, 'cantidad', 1, 7, 3),
    }
  },
  summarize: (input) => clip(`${(input.redes as string[]).join(', ')}: ${input.tema}`),
  instructions: [
    'Tu tarea: escribir la cantidad pedida de publicaciones por cada red indicada, con el tono pedido.',
    'Adapta el largo y el estilo a cada red. Usa nombres y precios reales del catálogo.',
    'horaSugerida en formato "lunes 18:00" (hora de Costa Rica), pensando en cuándo el público está conectado.',
  ].join('\n'),
  tools: [buscarCatalogo],
  output: s.object({
    publicaciones: s.array(
      s.object({
        red: s.enum([...NETWORKS]),
        texto: s.string(),
        hashtags: s.array(s.string()),
        horaSugerida: s.string(),
        ideaVisual: s.string(),
      }),
      undefined,
      { minItems: 1 },
    ),
  }),
  review: () => 'Borradores de redes sociales: requieren aprobación humana antes de publicar',
}
