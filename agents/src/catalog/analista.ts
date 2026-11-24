import { asObject, clip, dateRange, s, text } from '../core/schema.js'
import type { AgentDefinition } from '../core/types.js'
import { embudoProspectos, resumenCitas, resumenVentas } from './tools.js'

/** Agente 7: responde preguntas de negocio cruzando ventas, prospectos y citas. */
export const analista: AgentDefinition = {
  code: 'analista',
  slug: 'analytics',
  name: 'Analista de datos',
  area: 'Gerencia',
  description: 'Cruza ventas, prospectos y citas de un periodo para responder preguntas de negocio con cifras.',
  roles: ['owner', 'admin'],
  inputExample: { pregunta: '¿Cómo nos fue en noviembre comparado con octubre?', desde: '2026-10-01', hasta: '2026-11-30' },
  parseInput(raw) {
    const body = asObject(raw)
    dateRange(body.desde, body.hasta)
    return { pregunta: text(body.pregunta, 'la pregunta', { max: 2_000, min: 5 }), desde: body.desde, hasta: body.hasta }
  },
  summarize: (input) => clip(`${input.desde} a ${input.hasta}: ${input.pregunta}`),
  instructions: [
    'Tu tarea: responder la pregunta de negocio con cifras de las herramientas, dentro del rango de la entrada.',
    'Puedes consultar subrangos (por ejemplo mes por mes) para comparar. Cada cifra debe salir de una herramienta.',
    'Las recomendaciones deben ser concretas y accionables para una pyme.',
  ].join('\n'),
  tools: [resumenVentas, embudoProspectos, resumenCitas],
  maxSteps: 10,
  output: s.object({
    resumen: s.string(),
    metricas: s.array(s.object({ nombre: s.string(), valor: s.string() })),
    hallazgos: s.array(s.string()),
    recomendaciones: s.array(s.string()),
  }),
  review: () => null,
}
