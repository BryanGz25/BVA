import { API_URL } from './apiBase'
import { getJson, postJson } from './httpClient'
export type Id = string | number
export type GatewayName = 'simulated' | 'onvo' | 'paypal'
export type Product = {
  id: Id
  kind: 'agent' | 'pack' | 'extra_runs'
  code: string
  name: string
  price: string
  tax: string
  total: string
  currency: 'CRC'
  includedRuns: number
  agents: { code: string; name: string; runs: number }[]
  isActive: boolean
}
export type Subscription = {
  id: Id
  kind: string
  productCode: string
  agents: { code: string; name: string }[]
  subtotal: string
  tax: string
  total: string
  currency: string
  status: 'active' | 'grace' | 'paused' | 'cancelled'
  currentPeriodStart: string
  currentPeriodEnd: string
  graceUntil: string | null
  pausedReason: string | null
  cancelAtPeriodEnd: boolean
  cancelledAt: string | null
  provider: string
}
export type Order = {
  id: Id
  kind: string
  productCode: string
  agents: { code: string; name: string }[]
  quantity: number
  extraRuns: number
  subtotal: string
  tax: string
  total: string
  currency: string
  status: 'pending' | 'paid' | 'failed' | 'expired' | 'cancelled' | 'refunded' | 'review'
  provider: string
  /** Lo que cobra la pasarela si no es en colones (PayPal: dólares). */
  charge: { amount: string; currency: string } | null
  checkoutUrl: string | null
  expiresAt: string | null
  paidAt: string | null
  createdAt: string
}
export type Quota = {
  agentCode: string
  agentName: string
  source: string | null
  includedRuns: number
  usedRuns: number
  extraRuns: number
  periodStart: string
  periodEnd: string | null
}
export type Store = {
  purchase: {
    enabled: boolean
    provider: GatewayName | null
    mode: 'test' | 'live' | null
    /** Formas de pago a elegir, la principal primero. */
    providers: { name: GatewayName; mode: 'test' | 'live' }[]
    /** Tipo de cambio con que PayPal cobra en dólares. */
    crcPerUsd: number
  }
  taxRate: number
  termsVersion: string
  trial: {
    available: boolean
    days: number
    runs: number
    used: { agentCode: string; agentName: string; endsAt: string } | null
  }
  products: Product[]
  licensed: { code: string; name: string; source: string }[]
  subscriptions: Subscription[]
  orders: Order[]
  quotas: Quota[]
  payments: {
    id: Id
    orderId: Id
    subscriptionId: Id | null
    subtotal: string
    tax: string
    total: string
    currency: string
    status: 'paid' | 'failed' | 'refunded' | 'disputed'
    paidAt: string | null
  }[]
}
export type OrderInput = {
  kind: Product['kind']
  code: string
  agentCode?: string
  quantity?: number
  termsAccepted: true
  termsVersion: string
  provider?: GatewayName
}
const base = `${API_URL}/agent-store`
const cookie = { credentials: 'include' as const }
export const fetchAgentStore = (signal?: AbortSignal) => getJson<Store>(base, { ...cookie, signal })
export const storeAction = (path: string, body: unknown = {}) =>
  postJson(`${base}/${path}`, body, cookie)
export const createAgentOrder = async (body: OrderInput) =>
  ((await storeAction('orders', body)) as { order: Order }).order
/** El cliente volvió de pagar: el servidor le pregunta a la pasarela (PayPal) por esa compra. */
export const confirmAgentOrder = async (id: Id) =>
  ((await storeAction(`orders/${id}/confirm`)) as { order: Order }).order
