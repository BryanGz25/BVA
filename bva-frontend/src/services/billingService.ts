import { crmGet } from './crmService'
import { API_URL } from './apiBase'
import { postJson } from './httpClient'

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
  /** Pagar el plan con PayPal (en dólares). null = PayPal apagado o sin plan. */
  paypal: PlanPaypalOffer | null
}

export type PlanPaypalOffer = {
  amount: string
  currency: 'USD'
  crcPerUsd: number
  periodEnd: string
  /** Si ya se puede pagar el siguiente periodo (desde `opensOn`). */
  payable: boolean
  opensOn: string
}

const cookie = { credentials: 'include' as const }

/** Crea el pago del plan en PayPal y devuelve adónde mandar al cliente. */
export const startPlanPaypal = async () =>
  (await postJson(`${API_URL}/billing/plan/paypal`, {}, cookie)) as { checkoutUrl: string; amount: string; currency: string }

/** El cliente volvió de PayPal con la orden (`token`): el servidor la revisa y, si está pagada, renueva el plan. */
export const confirmPlanPaypal = async (orderId: string) =>
  ((await postJson(`${API_URL}/billing/plan/paypal/confirm`, { orderId }, cookie)) as { status: 'paid' | 'pending' | 'unpaid' }).status

/** Estado de cuenta de la empresa: plan y agentes de IA juntos (dueño o administrador). */
export const fetchStatement = (signal?: AbortSignal) => crmGet<Statement>('/billing/statement', signal)
