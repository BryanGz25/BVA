/** Funciones puras de la facturación del panel: cómo agrupar la factura y qué permite el estado de pago. */
import type { PaymentStanding, Statement, StatementLine } from '../services/billingService'

export type InvoiceMode = 'junta' | 'separada'
export type InvoiceSection = { id: 'all' | 'plan' | 'agents'; lines: StatementLine[]; subtotal: number }

const subtotal = (lines: StatementLine[]) => Math.round(lines.reduce((sum, l) => sum + l.monthly, 0) * 100) / 100

/** Una sola factura con todo, o una por concepto (página y módulos / agentes de IA). */
export function invoiceSections(statement: Statement, mode: InvoiceMode): InvoiceSection[] {
  if (mode === 'junta') return statement.lines.length ? [{ id: 'all', lines: statement.lines, subtotal: statement.totals.monthly }] : []
  const plan = statement.lines.filter((l) => l.concept === 'plan')
  const agents = statement.lines.filter((l) => l.concept === 'agent')
  return [
    { id: 'plan' as const, lines: plan, subtotal: subtotal(plan) },
    { id: 'agents' as const, lines: agents, subtotal: subtotal(agents) },
  ].filter((s) => s.lines.length > 0)
}

/** Con un pago pendiente (en gracia o vencido) no se contratan servicios nuevos; el servidor hace lo mismo. */
export const canContract = (standing: PaymentStanding): boolean => standing === 'al_dia' || standing === 'sin_plan'

export type StandingTone = 'ok' | 'warn' | 'error' | 'neutral'

export const standingTone = (standing: PaymentStanding): StandingTone =>
  standing === 'al_dia' ? 'ok' : standing === 'gracia' ? 'warn' : standing === 'vencida' ? 'error' : 'neutral'

/** Agentes que siguen vigentes (los que terminan al cierre del periodo también cuentan hasta entonces). */
export const activeAgents = (statement: Statement): number =>
  statement.lines.filter((l) => l.concept === 'agent' && l.status !== 'paused').length
