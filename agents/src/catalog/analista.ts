import { asObject, clip, dateRange, s, text } from '../core/schema.js'
import type { AgentDefinition } from '../core/types.js'
import { embudoProspectos, resumenCitas, resumenVentas } from './tools.js'

const DATA_TOOLS = ['resumen_ventas', 'embudo_prospectos', 'resumen_citas']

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
    'Las recomendaciones deben ser concretas y accionables para una pyme. Si no hay datos, dilo en el resumen.',
  ].join('\n'),
  tools: [resumenVentas, embudoProspectos, resumenCitas],
  maxSteps: 10,
  output: s.object({
    resumen: s.string(),
    metricas: s.array(s.object({ nombre: s.string(), valor: s.string() })),
    hallazgos: s.array(s.string()),
    recomendaciones: s.array(s.string()),
  }),
  verify(_output, memory) {
    const problems: string[] = []
    if (!memory.calls.some((c) => DATA_TOOLS.includes(c.tool))) problems.push('Consulta al menos una herramienta de datos antes de responder')
    const { desde, hasta } = memory.input as { desde: string; hasta: string }
    // Fechas AAAA-MM-DD se comparan bien como texto.
    const outside = memory.calls.filter((c) => DATA_TOOLS.includes(c.tool) && (String(c.args.desde) < desde || String(c.args.hasta) > hasta))
    if (outside.length) problems.push(`Hiciste consultas fuera del rango ${desde} a ${hasta}; usa solo datos del rango pedido`)
    return problems
  },
  review: () => null,
}
