import { asObject, clip, describeText, s, text, topicOf } from '../core/schema.js'
import type { AgentDefinition } from '../core/types.js'
import { listarPersonal } from './tools.js'

/** Temas en los que siempre se recomienda abogado, aunque la IA no lo marque. */
const SENSITIVE = /despid|sanci[oó]n|embaraz|lactancia|incapacidad|acoso|liquidaci[oó]n|preaviso|cesant[ií]a|fuero|discrimina/i

/** Temas para la bitácora (se guarda el tema, nunca la consulta, que suele traer nombres y salarios). */
const TOPICS = [
  ['despido o liquidación', /despid|liquidaci[oó]n|preaviso|cesant[ií]a|renuncia/i],
  ['incapacidad o maternidad', /incapacidad|embaraz|lactancia|maternidad/i],
  ['aguinaldo', /aguinaldo/i],
  ['vacaciones', /vacaci/i],
  ['jornada u horas extra', /jornada|horas? extra|horario/i],
  ['salario', /salari|sueldo|planilla/i],
  ['conflicto o sanción', /sanci[oó]n|acoso|discrimina|amonest/i],
] as const

/**
 * Agente 5: orienta consultas de recursos humanos. No sustituye la asesoría legal: toda respuesta
 * queda en "revisar" para que una persona la apruebe antes de aplicarla.
 */
export const rrhh: AgentDefinition = {
  code: 'rrhh',
  slug: 'hr',
  name: 'Agente de recursos humanos',
  area: 'Recursos humanos',
  description: 'Orienta sobre vacaciones, aguinaldo, jornadas y personal según el Código de Trabajo de Costa Rica. Toda respuesta pasa por revisión humana.',
  roles: ['owner', 'admin', 'agent'],
  inputExample: { consulta: '¿Cómo se calcula el aguinaldo de una colaboradora que entró en marzo?' },
  parseInput(raw) {
    const body = asObject(raw)
    return { consulta: text(body.consulta, 'la consulta', { max: 4_000, min: 5 }) }
  },
  summarize: (input) => clip(describeText('Consulta de RR. HH.', input.consulta, topicOf(input.consulta, TOPICS))),
  instructions: [
    'Tu tarea: orientar la consulta de recursos humanos con base en el Código de Trabajo de Costa Rica.',
    'Cita en articulos los artículos del Código de Trabajo (u otra ley) en los que te basas, por ejemplo "Código de Trabajo, art. 153". Si no estás seguro del número, no lo inventes: deja la lista vacía y dilo en la respuesta.',
    'Si necesitas saber quién trabaja en la empresa, usa listar_personal. No inventes salarios ni fechas: si faltan, explica la fórmula.',
    'Si la consulta implica despidos, sanciones, embarazo, incapacidades o conflictos, marca requiereAbogado = true.',
  ].join('\n'),
  tools: [listarPersonal],
  output: s.object({
    respuesta: s.string(),
    articulos: s.array(s.string('Artículo citado, por ejemplo "Código de Trabajo, art. 153"'), 'Base legal de la respuesta'),
    accionesSugeridas: s.array(s.string()),
    requiereAbogado: s.boolean(),
  }),
  verify: (output) => (String(output.respuesta).trim().length < 20 ? ['La respuesta es demasiado corta para orientar'] : []),
  finalize: (output, memory) => ({
    ...output,
    // Red de seguridad: un tema delicado siempre pasa por un abogado.
    requiereAbogado: Boolean(output.requiereAbogado) || SENSITIVE.test(String(memory.input.consulta)),
  }),
  // Orientación legal generada por IA: nunca se aplica sin que una persona la revise.
  review: (output) =>
    output.requiereAbogado
      ? 'La consulta necesita revisión de un abogado laboral'
      : (output.articulos as string[]).length
        ? 'Orientación laboral: una persona debe revisarla y confirmar los artículos citados antes de aplicarla'
        : 'Orientación laboral sin artículos citados: una persona debe revisarla antes de aplicarla',
}
