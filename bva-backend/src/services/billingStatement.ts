/**
 * Estado de cuenta de una empresa: el plan (página y módulos) y los agentes de IA en un solo lugar.
 * El panel lo muestra como una factura junta o separada por concepto; los montos salen solo de la
 * base (lo registrado y lo cobrado por la pasarela), nunca de lo que mande el navegador.
 */
import { Op } from 'sequelize'
import { AgentPayment, AgentProduct, AgentSubscription } from '../models/agentCommerce.js'
import { SubscriptionPayment } from '../models/billing.js'
import { Subscription } from '../models/Subscription.js'
import type { Id } from '../models/shared.js'
import { paymentStanding, type PaymentStanding } from '../middlewares/requireActiveSubscription.js'
import { agentName } from './agentCatalog.js'

export type StatementLine = {
  id: string
  concept: 'plan' | 'agent'
  label: string
  detail: string
  status: string
  cycle: 'monthly' | 'yearly'
  /** Lo que se cobra en cada periodo, con IVA. */
  amount: number
  /** Equivalente mensual: un plan anual se reparte en 12. */
  monthly: number
  periodEnd: string
  cancelAtPeriodEnd: boolean
}

export type StatementPayment = { id: string; concept: 'plan' | 'agent'; label: string; amount: number; status: string; date: string }

export type Statement = {
  standing: PaymentStanding
  currency: string
  lines: StatementLine[]
  totals: { plan: number; agents: number; monthly: number }
  nextCharge: string | null
  payments: StatementPayment[]
}

const money = (value: string | number) => Math.round(Number(value) * 100) / 100
const isoDay = (value: Date | string) => (value instanceof Date ? value.toISOString() : String(value)).slice(0, 10)
const sum = (lines: StatementLine[]) => money(lines.reduce((total, line) => total + line.monthly, 0))

type PlanRow = Pick<Subscription, 'id' | 'plan' | 'status' | 'billingCycle' | 'price' | 'currentPeriodEnd'>
type AgentRow = Pick<AgentSubscription, 'id' | 'kind' | 'productCode' | 'agentCodes' | 'total' | 'status' | 'currentPeriodEnd' | 'cancelAtPeriodEnd'>
type PlanPaymentRow = Pick<SubscriptionPayment, 'id' | 'amount' | 'status' | 'paidOn'>
type AgentPaymentRow = Pick<AgentPayment, 'id' | 'total' | 'status' | 'paidAt'>

/** Arma el estado de cuenta a partir de las filas ya leídas (sin base: se prueba sola). */
export function buildStatement(input: {
  standing: PaymentStanding
  plan: PlanRow | null
  agents: AgentRow[]
  products: Map<string, string>
  planPayments: PlanPaymentRow[]
  agentPayments: AgentPaymentRow[]
}): Statement {
  const lines: StatementLine[] = []
  if (input.plan) {
    const amount = money(input.plan.price)
    const cycle = input.plan.billingCycle
    lines.push({
      id: `plan-${input.plan.id}`,
      concept: 'plan',
      label: input.plan.plan,
      detail: 'Página, panel y módulos',
      status: input.plan.status,
      cycle,
      amount,
      monthly: cycle === 'yearly' ? money(amount / 12) : amount,
      periodEnd: isoDay(input.plan.currentPeriodEnd),
      cancelAtPeriodEnd: false,
    })
  }
  for (const agent of input.agents) {
    const amount = money(agent.total)
    lines.push({
      id: `agent-${agent.id}`,
      concept: 'agent',
      label: input.products.get(agent.productCode) ?? agent.productCode,
      detail: agent.agentCodes.map(agentName).join(', '),
      status: agent.status,
      cycle: 'monthly',
      amount,
      monthly: amount,
      periodEnd: isoDay(agent.currentPeriodEnd),
      cancelAtPeriodEnd: agent.cancelAtPeriodEnd,
    })
  }
  const planLines = lines.filter((l) => l.concept === 'plan')
  const agentLines = lines.filter((l) => l.concept === 'agent')
  const upcoming = lines.filter((l) => !l.cancelAtPeriodEnd).map((l) => l.periodEnd).sort()
  const planLabel = input.plan?.plan ?? 'Plan'
  const payments: StatementPayment[] = [
    ...input.planPayments.map((p) => ({ id: `plan-${p.id}`, concept: 'plan' as const, label: planLabel, amount: money(p.amount), status: p.status, date: isoDay(p.paidOn) })),
    ...input.agentPayments.map((p) => ({ id: `agent-${p.id}`, concept: 'agent' as const, label: 'Agentes de IA', amount: money(p.total), status: p.status, date: isoDay(p.paidAt) })),
  ].sort((a, b) => b.date.localeCompare(a.date))
  return {
    standing: input.standing,
    currency: 'CRC',
    lines,
    totals: { plan: sum(planLines), agents: sum(agentLines), monthly: sum(lines) },
    nextCharge: upcoming[0] ?? null,
    payments: payments.slice(0, 40),
  }
}

/** Lee de la base lo que necesita el estado de cuenta, solo de esta empresa. */
export async function companyStatement(tenantId: Id): Promise<Statement> {
  const [standing, plan, agents, planPayments, agentPayments] = await Promise.all([
    paymentStanding(tenantId),
    Subscription.findOne({ where: { tenantId, status: { [Op.ne]: 'cancelled' } }, order: [['currentPeriodEnd', 'DESC'], ['id', 'DESC']] }),
    AgentSubscription.findAll({ where: { tenantId, status: { [Op.ne]: 'cancelled' } }, order: [['id', 'ASC']], limit: 50 }),
    SubscriptionPayment.findAll({ where: { tenantId }, order: [['paidOn', 'DESC'], ['id', 'DESC']], limit: 40 }),
    AgentPayment.findAll({ where: { tenantId }, order: [['paidAt', 'DESC']], limit: 40 }),
  ])
  const codes = [...new Set(agents.map((a) => a.productCode))]
  const products = codes.length ? await AgentProduct.findAll({ where: { code: { [Op.in]: codes } }, attributes: ['code', 'name'] }) : []
  return buildStatement({ standing, plan, agents, products: new Map(products.map((p) => [p.code, p.name])), planPayments, agentPayments })
}
