import { cleanHashtags } from '../core/checks.js'
import { asObject, clip, describeText, integer, listOf, oneOf, s, text } from '../core/schema.js'
import type { AgentDefinition } from '../core/types.js'
import { buscarCatalogo } from './tools.js'

const NETWORKS = ['facebook', 'instagram', 'linkedin', 'tiktok', 'x'] as const
const TONES = ['cercano', 'profesional', 'divertido'] as const
/** Largo máximo del texto por red (X cuenta los hashtags dentro del texto). */
const MAX_TEXT: Record<string, number> = { x: 280, instagram: 2_200, tiktok: 2_200, facebook: 5_000, linkedin: 3_000 }

type Post = { red: string; texto: string; hashtags: string[]; horaSugerida: string; ideaVisual: string }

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
  summarize: (input) => clip(`${(input.redes as string[]).join(', ')}: ${input.cantidad} por red, ${describeText('tema', input.tema)}`),
  instructions: [
    'Tu tarea: escribir exactamente "cantidad" publicaciones por cada red de la entrada, con el tono pedido.',
    'Adapta el largo y el estilo a cada red (X: máximo 280 caracteres contando hashtags). Usa nombres y precios reales del catálogo.',
    'horaSugerida en formato "lunes 18:00" (hora de Costa Rica), pensando en cuándo el público está conectado. Máximo 10 hashtags.',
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
  verify(output, memory) {
    const problems: string[] = []
    const posts = output.publicaciones as Post[]
    const wanted = memory.input.redes as string[]
    const count = memory.input.cantidad as number
    const extra = [...new Set(posts.map((p) => p.red).filter((red) => !wanted.includes(red)))]
    if (extra.length) problems.push(`No se pidieron publicaciones para: ${extra.join(', ')}`)
    for (const red of wanted) {
      const n = posts.filter((p) => p.red === red).length
      if (n !== count) problems.push(`Se pidieron ${count} publicaciones para ${red} y hay ${n}`)
    }
    for (const p of posts) {
      const length = p.red === 'x' ? `${p.texto} ${cleanHashtags(p.hashtags).join(' ')}`.length : p.texto.length
      if (length > MAX_TEXT[p.red]) problems.push(`Una publicación de ${p.red} pasa de ${MAX_TEXT[p.red]} caracteres`)
      if (!p.texto.trim()) problems.push(`Hay una publicación de ${p.red} sin texto`)
    }
    return problems
  },
  finalize: (output) => ({
    ...output,
    publicaciones: (output.publicaciones as Post[]).map((p) => ({ ...p, hashtags: cleanHashtags(p.hashtags) })),
  }),
  review: () => 'Borradores de redes sociales: requieren aprobación humana antes de publicar',
}
