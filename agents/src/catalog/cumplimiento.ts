import { asObject, clip, describeText, s, text, topicOf } from '../core/schema.js'
import type { AgentDefinition } from '../core/types.js'
import { resumenBitacora } from './tools.js'

/** Datos sensibles según la Ley 8968: siempre revisión legal. */
const SENSITIVE = /salud|m[eé]dic|paciente|menor(es)?\b|niñ|biom[eé]tric|huella|religi|sexual|origen [eé]tnico|antecedentes|transfer|extranjer|fuera del pa[ií]s/i

/** Agente 8: revisa cumplimiento de protección de datos y uso de los agentes. Solo orienta. */
export const cumplimiento: AgentDefinition = {
  code: 'cumplimiento',
  slug: 'compliance',
  name: 'Asistente de cumplimiento',
  area: 'Gobernanza',
  description: 'Orienta sobre protección de datos (Ley 8968) y revisa el uso de los agentes de IA de la empresa.',
  roles: ['owner', 'admin', 'viewer'],
  inputExample: { consulta: '¿Qué debemos revisar antes de guardar datos de pacientes que llegan por WhatsApp?' },
  parseInput(raw) {
    const body = asObject(raw)
    return { consulta: text(body.consulta, 'la consulta', { max: 4_000, min: 5 }) }
  },
  summarize: (input) =>
    clip(describeText('Consulta de cumplimiento', input.consulta, topicOf(input.consulta, [['datos sensibles', SENSITIVE], ['uso de agentes', /agente|bit[aá]cora|\bia\b/i]], 'protección de datos'))),
  instructions: [
    'Tu tarea: orientar sobre cumplimiento con la Ley 8968 de Protección de la Persona frente al Tratamiento de sus Datos Personales y los lineamientos de la PRODHAB.',
    'Si la consulta trata del uso de los agentes, revisa la bitácora con resumen_bitacora (por ejemplo, los últimos 30 días).',
    'Clasifica cada riesgo como bajo, medio o alto. Cita la norma en referencias solo si estás seguro.',
    'Marca requiereRevisionLegal = true ante datos sensibles (salud, menores, biométricos) o transferencias fuera del país.',
  ].join('\n'),
  tools: [resumenBitacora],
  output: s.object({
    respuesta: s.string(),
    riesgos: s.array(s.object({ descripcion: s.string(), nivel: s.enum(['bajo', 'medio', 'alto']) })),
    referencias: s.array(s.string()),
    requiereRevisionLegal: s.boolean(),
  }),
  verify: (output) => (String(output.respuesta).trim().length < 20 ? ['La respuesta es demasiado corta para orientar'] : []),
  finalize: (output, memory) => ({
    ...output,
    requiereRevisionLegal: Boolean(output.requiereRevisionLegal) || SENSITIVE.test(String(memory.input.consulta)),
  }),
  review(output) {
    if (output.requiereRevisionLegal) return 'Requiere revisión legal'
    const high = (output.riesgos as Array<{ nivel: string }>).some((risk) => risk.nivel === 'alto')
    return high ? 'Se detectaron riesgos altos' : null
  },
}
