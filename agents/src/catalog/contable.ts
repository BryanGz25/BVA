import { asObject, clip, dateRange, optionalText, s } from '../core/schema.js'
import type { AgentDefinition } from '../core/types.js'
import { resumenVentas } from './tools.js'

/** Agente 4: cierre contable del periodo a partir de los pedidos registrados. */
export const contable: AgentDefinition = {
  code: 'contable',
  slug: 'accounting',
  name: 'Agente contable',
  area: 'Contabilidad',
  description: 'Resume ingresos e impuestos de un periodo, detecta inconsistencias y sugiere acciones.',
  roles: ['owner', 'admin', 'agent'],
  inputExample: { desde: '2026-11-01', hasta: '2026-11-30', pregunta: '¿Cómo cerramos noviembre?' },
  parseInput(raw) {
    const body = asObject(raw)
    dateRange(body.desde, body.hasta)
    return { desde: body.desde, hasta: body.hasta, pregunta: optionalText(body.pregunta, 'la pregunta', { max: 1_000 }) }
  },
  summarize: (input) => clip(`Periodo ${input.desde} a ${input.hasta}`),
  instructions: [
    'Tu tarea: revisar las ventas del periodo de la entrada con resumen_ventas y preparar un resumen contable.',
    'Usa exactamente los montos que devuelve la herramienta. El IVA general en Costa Rica es 13 %.',
    'Agrega en alertas lo que un contador debería revisar (pedidos pendientes, reembolsos, impuesto que no cuadra, datos recortados).',
  ].join('\n'),
  tools: [resumenVentas],
  output: s.object({
    resumen: s.string(),
    ingresos: s.number('Total de pedidos pagados, enviados o entregados'),
    impuestos: s.number(),
    pedidos: s.integer(),
    alertas: s.array(s.string()),
    recomendaciones: s.array(s.string()),
  }),
  review: (output) => ((output.alertas as string[]).length ? 'Hay alertas contables para revisar' : null),
}
