import { asObject, clip, s, text } from '../core/schema.js'
import type { AgentDefinition } from '../core/types.js'
import { listarPersonal } from './tools.js'

/** Temas en los que siempre se recomienda abogado, aunque la IA no lo marque. */
const SENSITIVE = /despid|sanci[oó]n|embaraz|lactancia|incapacidad|acoso|liquidaci[oó]n|preaviso|cesant[ií]a|fuero|discrimina/i

/** Agente 5: orienta consultas de recursos humanos. No sustituye la asesoría legal. */
export const rrhh: AgentDefinition = {
  code: 'rrhh',
  slug: 'hr',
  name: 'Agente de recursos humanos',
  area: 'Recursos humanos',
  description: 'Orienta sobre vacaciones, aguinaldo, jornadas y personal según el Código de Trabajo de Costa Rica.',
  roles: ['owner', 'admin', 'agent'],
  inputExample: { consulta: '¿Cómo se calcula el aguinaldo de una colaboradora que entró en marzo?' },
  parseInput(raw) {
    const body = asObject(raw)
    return { consulta: text(body.consulta, 'la consulta', { max: 4_000, min: 5 }) }
  },
  summarize: (input) => clip(`Consulta: ${input.consulta}`),
  instructions: [
    'Tu tarea: orientar la consulta de recursos humanos con base en el Código de Trabajo de Costa Rica.',
    'Si necesitas saber quién trabaja en la empresa, usa listar_personal. No inventes salarios ni fechas: si faltan, explica la fórmula.',
    'Si la consulta implica despidos, sanciones, embarazo, incapacidades o conflictos, marca requiereAbogado = true.',
  ].join('\n'),
  tools: [listarPersonal],
  output: s.object({
    respuesta: s.string(),
    accionesSugeridas: s.array(s.string()),
    requiereAbogado: s.boolean(),
  }),
  verify: (output) => (String(output.respuesta).trim().length < 20 ? ['La respuesta es demasiado corta para orientar'] : []),
  finalize: (output, memory) => ({
    ...output,
    // Red de seguridad: un tema delicado siempre pasa por un abogado.
    requiereAbogado: Boolean(output.requiereAbogado) || SENSITIVE.test(String(memory.input.consulta)),
  }),
  review: (output) => (output.requiereAbogado ? 'La consulta necesita revisión de un abogado laboral' : null),
}
