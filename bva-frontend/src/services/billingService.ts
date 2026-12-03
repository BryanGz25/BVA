import { crmGet } from './crmService'

/** Cómo va la empresa con el pago (lo decide el servidor). */
export type PaymentStanding = 'al_dia' | 'gracia' | 'vencida' | 'sin_plan'

export type StatementLine = {
  id: string
  concept: 'plan' | 'agent'
  label: string
  detail: string
  status: string
  cycle: 'monthly' | 'yearly'
  amount: number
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

/** Estado de cuenta de la empresa: plan y agentes de IA juntos (dueño o administrador). */
export const fetchStatement = (signal?: AbortSignal) => crmGet<Statement>('/billing/statement', signal)
