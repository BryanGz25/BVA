/** Cifras del resultado de un agente, como las lee el dueño. Funciones puras. */
import type { AgentMetric } from '../services/agentWorkService'

/** 84000 CRC → «₡84 000»; 12 → «12». */
const PERCENT = new Set(['weekChange', 'occupancy30'])

export function metricValue(m: AgentMetric): string {
  if (PERCENT.has(m.key)) return `${m.key === 'weekChange' && m.value > 0 ? '+' : ''}${m.value}%`
  if (!m.currency) return new Intl.NumberFormat('es-CR').format(m.value)
  return new Intl.NumberFormat('es-CR', { style: 'currency', currency: m.currency, maximumFractionDigits: 0 }).format(m.value)
}

/** La primera cifra es la principal (se muestra en grande); las demás, al lado. */
export function splitMetrics(metrics: readonly AgentMetric[]): { main: AgentMetric[]; rest: AgentMetric[] } {
  if (!metrics.length) return { main: [], rest: [] }
  const key = metrics[0]!.key
  return { main: metrics.filter((m) => m.key === key), rest: metrics.filter((m) => m.key !== key) }
}
