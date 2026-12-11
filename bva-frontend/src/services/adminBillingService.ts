import { getJson, patchJson, postJson } from './httpClient'
import { API_URL } from './apiBase'
import type { ApiTenant, Id } from './adminTenantService'

/** Suscripciones, pagos e ingresos del panel de super administrador (cookie HttpOnly). */
const withCookie = { credentials: 'include' as const }
const base = `${API_URL}/admin`
const idUrl = (resource: string, id: Id) => `${base}/${resource}/${encodeURIComponent(String(id))}`

export type PlanKey = 'starter' | 'growth' | 'pro'
export type SubscriptionStatus = 'trialing' | 'active' | 'past_due' | 'cancelled'
export type BillingCycle = 'monthly' | 'yearly'
export type PaymentMethodKey = 'sinpe' | 'card' | 'transfer' | 'cash' | 'other' | 'paypal'
export type PaymentStatusKey = 'pending' | 'paid' | 'rejected'

export type ApiSubscription = {
  id: Id
  tenantId: Id
  tenant: string | null
  plan: PlanKey
  status: SubscriptionStatus
  billingCycle: BillingCycle
  price: string
  currency: string
  currentPeriodStart: string
  currentPeriodEnd: string
}
export type ApiPayment = {
  id: Id
  subscriptionId: Id
  tenant: string | null
  amount: string
  currency: string
  method: PaymentMethodKey
  status: PaymentStatusKey
  paidOn: string
  reference: string | null
}
export type RevenueByCurrency = {
  currency: string
  activeSubscriptions: number
  monthlyRecurring: string
  collectedThisMonth: string
  pending: string
  byMonth: { month: string; total: string }[]
}
export type NewSubscription = {
  tenantId: string
  plan: PlanKey
  billingCycle: BillingCycle
  status: SubscriptionStatus
  price: number
  currentPeriodStart: string
  currentPeriodEnd: string
}
export type NewPayment = {
  amount: number
  method: PaymentMethodKey
  status: PaymentStatusKey
  paidOn: string
  reference?: string
  renew: boolean
}

type Page<T> = { items: T[]; total: number; page: number; pages: number }
export type ListQuery = { status: string; page: number; due?: string; tenantId?: string }

const query = ({ status, page, due, tenantId }: ListQuery) =>
  new URLSearchParams({
    page: String(page),
    limit: '20',
    ...(status ? { status } : {}),
    ...(due ? { due } : {}),
    ...(tenantId ? { tenantId } : {}),
  })

export const fetchSubscriptions = (q: ListQuery, signal?: AbortSignal) =>
  getJson<Page<ApiSubscription>>(`${base}/subscriptions?${query(q)}`, { ...withCookie, signal })

/** Empresas para elegir al crear una suscripción. */
export const fetchTenantOptions = (signal?: AbortSignal) =>
  getJson<{ items: ApiTenant[] }>(`${base}/tenants?limit=100`, { ...withCookie, signal })

export const createSubscription = (input: NewSubscription) => postJson(`${base}/subscriptions`, input, withCookie)

export const setSubscriptionStatus = (id: Id, status: SubscriptionStatus) => patchJson(idUrl('subscriptions', id), { status }, withCookie)

export const registerPayment = (subscriptionId: Id, input: NewPayment) =>
  postJson(`${idUrl('subscriptions', subscriptionId)}/payments`, input, withCookie)

export const fetchPayments = (q: ListQuery, signal?: AbortSignal) =>
  getJson<Page<ApiPayment>>(`${base}/payments?${query(q)}`, { ...withCookie, signal })

export const resolvePayment = (id: Id, status: 'paid' | 'rejected', renew: boolean) =>
  patchJson(idUrl('payments', id), { status, renew }, withCookie)

export const fetchRevenue = (signal?: AbortSignal) =>
  getJson<{ currencies: RevenueByCurrency[] }>(`${base}/revenue`, { ...withCookie, signal })
