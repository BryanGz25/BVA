import { asObject, clip, dateRange, describeText, s, text } from '../core/schema.js'
import type { AgentDefinition, CountSummary, RunMemory, SalesSummary } from '../core/types.js'
import { embudoProspectos, resumenCitas, resumenVentas } from './tools.js'

const DATA_TOOLS = ['resumen_ventas', 'embudo_prospectos', 'resumen_citas']
const PAID = ['paid', 'shipped', 'delivered']

type Metric = { nombre: string; valor: string }

const money = (value: number) => value.toFixed(2)
const percent = (part: number, total: number) => (total > 0 ? `${((part / total) * 100).toFixed(1)} %` : 'sin datos')

/**
 * Métricas calculadas en código con lo que devolvieron las herramientas, una tanda por cada
 * consulta (rango) que hizo la IA. Así ninguna cifra del informe depende de la IA.
 */
function computeMetrics(memory: RunMemory): Metric[] {
  const metrics: Metric[] = []
  for (const call of memory.calls) {
    const period = `${String(call.args.desde)} a ${String(call.args.hasta)}`
    if (call.tool === 'resumen_ventas') {
      const sales = call.result as SalesSummary
      const paidOrders = PAID.reduce((sum, status) => sum + (sales.byStatus?.[status] ?? 0), 0)
      const total = Number(sales.paidTotal)
      metrics.push(
        { nombre: `Ventas cobradas (${period})`, valor: money(total) },
        { nombre: `Impuestos cobrados (${period})`, valor: money(Number(sales.paidTax)) },
        { nombre: `Pedidos (${period})`, valor: String(sales.orders) },
        { nombre: `Ticket promedio (${period})`, valor: paidOrders > 0 ? money(total / paidOrders) : 'sin datos' },
      )
      if (sales.truncated) metrics.push({ nombre: `Aviso (${period})`, valor: 'Había más pedidos de los que se pudieron sumar' })
    } else if (call.tool === 'embudo_prospectos') {
      const funnel = call.result as CountSummary
      metrics.push(
        { nombre: `Prospectos nuevos (${period})`, valor: String(funnel.total) },
        { nombre: `Prospectos ganados (${period})`, valor: String(funnel.byStatus?.won ?? 0) },
        { nombre: `Tasa de cierre (${period})`, valor: percent(funnel.byStatus?.won ?? 0, funnel.total) },
      )
    } else if (call.tool === 'resumen_citas') {
      const appts = call.result as CountSummary
      metrics.push(
        { nombre: `Citas (${period})`, valor: String(appts.total) },
        { nombre: `Citas atendidas (${period})`, valor: String(appts.byStatus?.completed ?? 0) },
        { nombre: `Ausencias (${period})`, valor: `${appts.byStatus?.no_show ?? 0} (${percent(appts.byStatus?.no_show ?? 0, appts.total)})` },
      )
    }
  }
  return metrics
}

/** Agente 7: responde preguntas de negocio cruzando ventas, prospectos y citas. */
export const analista: AgentDefinition = {
  code: 'analista',
  slug: 'analytics',
  name: 'Analista de datos',
  area: 'Gerencia',
  description: 'Cruza ventas, prospectos y citas de un periodo para responder preguntas de negocio con cifras calculadas desde la base.',
  roles: ['owner', 'admin'],
  inputExample: { pregunta: '¿Cómo nos fue en noviembre comparado con octubre?', desde: '2026-10-01', hasta: '2026-11-30' },
  parseInput(raw) {
    const body = asObject(raw)
    dateRange(body.desde, body.hasta)
    return { pregunta: text(body.pregunta, 'la pregunta', { max: 2_000, min: 5 }), desde: body.desde, hasta: body.hasta }
  },
  summarize: (input) => clip(`${input.desde} a ${input.hasta}: ${describeText('pregunta', input.pregunta)}`),
  instructions: [
    'Tu tarea: responder la pregunta de negocio con cifras de las herramientas, dentro del rango de la entrada.',
    'Puedes consultar subrangos (por ejemplo mes por mes) para comparar. Cada cifra debe salir de una herramienta.',
    'Las métricas finales las calcula el sistema con los datos que consultes; en metricas pon las que usaste para razonar.',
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
  // Las cifras de la IA se reemplazan por las calculadas en código con los datos de las herramientas.
  finalize: (output, memory) => ({ ...output, metricas: computeMetrics(memory) }),
  review: () => null,
}
