import { API_URL } from './apiBase'
import { getJson, postJson, putJson } from './httpClient'
import { fetchTenantOptions } from './adminBillingService'
import type { Product, Subscription, Order, Quota } from './agentStoreService'
type Tenant = { tenantId: string | number; tenantName: string }
export type AgentSales = {
  purchaseProvider: string | null
  summary: {
    activeSubscriptions: number
    inGrace: number
    paused: number
    monthlyRecurring: string
    revenueThisMonth: string
    aiCostThisMonth: string
    ordersInReview: number
  }
  products: Product[]
  subscriptions: (Subscription & Tenant)[]
  orders: (Order & Tenant & { reviewReason: string | null })[]
  quotas: (Quota & Tenant)[]
}
const base = `${API_URL}/admin/agent-sales`
const cookie = { credentials: 'include' as const }
export const fetchAgentSales = async (signal: AbortSignal) => {
  const [sales, tenants] = await Promise.all([
    getJson<AgentSales>(base, { ...cookie, signal }),
    fetchTenantOptions(signal),
  ])
  return { ...sales, tenants: tenants.items }
}
export const salesAction = (path: string, body: unknown = {}) =>
  postJson(`${base}/${path}`, body, cookie)
export const updateAgentProduct = (
  id: string | number,
  body: { price: string; includedRuns: number; isActive: boolean },
) => putJson(`${base}/products/${id}`, body, cookie)
