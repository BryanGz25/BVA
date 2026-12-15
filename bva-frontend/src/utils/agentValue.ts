import { agentSections, agentValue as text } from '../content/es'
import type { SetupHints, ValueMetric } from '../services/agentValueService'

/** Orden de las cifras de cada agente: la primera es la principal (la que se compara con el mes anterior). */
export const METRIC_ORDER: Readonly<Record<string, readonly string[]>> = {
  atencion: ['booked', 'leadsWon', 'wonValue', 'chatsResolved', 'leadsCaptured', 'moved', 'cancelled', 'chatsHuman'],
  rag: ['chatsResolved', 'leadsCaptured', 'chatsHuman'],
  citas: ['confirmed', 'cancelledEarly', 'moved', 'sent'],
  cobros: ['recovered', 'payments', 'accountsPaid', 'reminders'],
  ventas: ['advanced', 'pipeline', 'contacted'],
  logistica: ['dispatches'],
  facturas: ['invoices'],
}

const amount = (value: number, currency = 'CRC') =>
  new Intl.NumberFormat('es-CR', { style: 'currency', currency, maximumFractionDigits: 0 }).format(value)

/** «12 citas agendadas», «₡180 000 recuperados (aproximado)»; null si la cifra no tiene texto. */
export function metricPhrase(m: ValueMetric): string | null {
  const phrase = m.currency ? text.money[m.key]?.(amount(m.value, m.currency)) : text.metrics[m.key]?.(m.value)
  if (!phrase) return null
  return m.approximate ? `${phrase} (${text.approximate})` : phrase
}

/** Cifras con algo que contar (o aproximadas), en el orden del agente. Sin ceros. */
export function orderedMetrics(code: string, metrics: readonly ValueMetric[]): ValueMetric[] {
  const order = METRIC_ORDER[code] ?? []
  const rank = (key: string) => (order.includes(key) ? order.indexOf(key) : order.length)
  return metrics.filter((m) => m.value > 0 || m.approximate).sort((a, b) => rank(a.key) - rank(b.key))
}

export const phrases = (code: string, metrics: readonly ValueMetric[]): string[] =>
  orderedMetrics(code, metrics).map(metricPhrase).filter((p): p is string => p !== null)

/** «~45 min», «~3 h», «~2,5 h»; null sin tiempo. */
export function hoursLabel(minutes: number): string | null {
  if (minutes <= 0) return null
  if (minutes < 60) return `~${minutes} min`
  return `~${(Math.round(minutes / 6) / 10).toLocaleString('es-CR')} h`
}

/** Comparación de la cifra principal de conteo con el mes anterior. null si ninguno de los dos tiene. */
export function comparison(code: string, current: readonly ValueMetric[], previous: readonly ValueMetric[]): string | null {
  const counts = (list: readonly ValueMetric[]) => orderedMetrics(code, list).filter((m) => !m.currency)
  const key = counts(current)[0]?.key ?? counts(previous)[0]?.key
  if (!key) return null
  const value = (list: readonly ValueMetric[]) => list.find((m) => m.key === key && !m.currency)?.value ?? 0
  const diff = value(current) - value(previous)
  if (diff === 0) return text.same
  const phrase = metricPhrase({ key, value: Math.abs(diff) })
  return phrase ? (diff > 0 ? text.more(phrase) : text.less(phrase)) : null
}

/** Qué falta para que un agente sin actividad trabaje (los avisos de módulos, catálogo, horario…). */
export function setupLines(setup: SetupHints | null): string[] {
  if (!setup) return []
  const name = (key: string) => agentSections.moduleNames[key as keyof typeof agentSections.moduleNames] ?? key
  return [
    ...(setup.missing.data.length ? [agentSections.missingData(setup.missing.data.map(name).join(' o '))] : []),
    ...(setup.missing.action ? [agentSections.missingAction(name(setup.missing.action))] : []),
    ...(setup.catalog ? [text.setup.catalog] : []),
    ...(setup.hours ? [text.setup.hours] : []),
    ...(setup.whatsapp ? [text.setup.whatsapp] : []),
    ...(setup.schedule ? [text.setup.schedule] : []),
  ]
}

/** «diciembre de 2026» (el mes es AAAA-MM, sin zona horaria). */
export const monthName = (month: string) =>
  new Intl.DateTimeFormat('es-CR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${month}-01T12:00:00Z`))

/** Fecha y hora local de la empresa: «15/12/2026 12:00». */
export const localMoment = (iso: string, timezone: string) =>
  new Intl.DateTimeFormat('es-CR', { dateStyle: 'short', timeStyle: 'short', timeZone: timezone }).format(new Date(iso))

/** Mes en curso (AAAA-MM) en el navegador: tope del selector (el servidor valida con la zona de la empresa). */
export const thisMonth = (now = new Date()) => now.toLocaleDateString('en-CA').slice(0, 7)

const WHY: Readonly<Record<string, keyof typeof text.why>> = { chatsResolved: 'chats', recovered: 'reminders', reminders: 'reminders', leadsWon: 'leads', wonValue: 'leads' }

/** Por qué son aproximadas las cifras de una tarjeta (una nota por motivo, sin repetir). */
export function approximateNotes(metrics: readonly ValueMetric[]): string[] {
  const reasons = new Set(metrics.filter((m) => m.approximate && WHY[m.key]).map((m) => WHY[m.key]!))
  return (['chats', 'reminders', 'leads'] as const).filter((r) => reasons.has(r)).map((r) => text.why[r])
}

/** Pérdida real: solo una licencia pagada (con ingreso) cuyo margen es negativo. Prueba o cortesía, nunca. */
export const isLoss = (row: { revenue: string | null; margin: string | null }) =>
  row.revenue !== null && row.margin !== null && Number(row.margin) < 0
