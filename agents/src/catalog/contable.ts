import { callWith } from '../core/checks.js'
import { asObject, clip, dateRange, optionalText, s } from '../core/schema.js'
import type { AgentDefinition, SalesSummary } from '../core/types.js'
import { resumenVentas, tipoCambio } from './tools.js'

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
    'Tu tarea: revisar las ventas con resumen_ventas usando EXACTAMENTE desde y hasta de la entrada, y preparar un resumen contable.',
    'Usa exactamente los montos que devuelve la herramienta (paidTotal, paidTax, orders). El IVA general en Costa Rica es 13 %.',
    'Agrega en alertas lo que un contador debería revisar (pedidos pendientes, reembolsos, impuesto que no cuadra, datos recortados).',
  ].join('\n'),
  tools: [resumenVentas, tipoCambio],
  requiredTools: ['resumen_ventas'],
  output: s.object({
    resumen: s.string(),
    ingresos: s.number('Total de pedidos pagados, enviados o entregados'),
    impuestos: s.number(),
    pedidos: s.integer(),
    alertas: s.array(s.string()),
    recomendaciones: s.array(s.string()),
  }),
  verify(_output, memory) {
    const exact = callWith<SalesSummary>(memory, 'resumen_ventas', (a) => a.desde === memory.input.desde && a.hasta === memory.input.hasta)
    return exact ? [] : [`Consulta resumen_ventas con desde ${memory.input.desde} y hasta ${memory.input.hasta}`]
  },
  finalize(output, memory) {
    // Las cifras salen de la base de datos, no de la IA.
    const data = callWith<SalesSummary>(memory, 'resumen_ventas', (a) => a.desde === memory.input.desde && a.hasta === memory.input.hasta)
    if (!data) return output
    const alertas = [...(output.alertas as string[])]
    if (data.truncated) alertas.push('El periodo tiene más pedidos de los que se pudieron sumar: revisar el reporte completo')
    return { ...output, ingresos: Number(data.paidTotal), impuestos: Number(data.paidTax), pedidos: data.orders, alertas }
  },
  review: (output) => ((output.alertas as string[]).length ? 'Hay alertas contables para revisar' : null),
}
