/** Arma la lista «Por atender» del resumen: solo lo que tiene pendientes, lo más urgente primero. */
import type { AdminDashboard } from '../services/adminTenantService'
import type { adminLive } from '../content/es'

export type AttentionItem = {
  key: keyof (typeof adminLive)['overview']['attention']
  count: number
  tab: string
  filter?: string
}

export function attentionItems({ attention, requests, security }: AdminDashboard): AttentionItem[] {
  const all: AttentionItem[] = [
    { key: 'overdueTickets', count: attention.overdueTickets ?? 0, tab: 'support', filter: 'open' },
    { key: 'pendingPayments', count: attention.pendingPayments, tab: 'payments', filter: 'pending' },
    { key: 'expiredSubscriptions', count: attention.expiredSubscriptions, tab: 'subscriptions', filter: 'expired' },
    { key: 'graceSubscriptions', count: attention.graceSubscriptions, tab: 'subscriptions', filter: 'grace' },
    { key: 'newRequests', count: requests.new, tab: 'requests', filter: 'new' },
    { key: 'openTickets', count: attention.openTickets ?? 0, tab: 'support', filter: 'open' },
    { key: 'pendingDeletions', count: attention.pendingDeletions, tab: 'deletions' },
    { key: 'agentOrdersInReview', count: attention.agentOrdersInReview, tab: 'agentSales', filter: 'review' },
    { key: 'activeBlocks', count: security.activeBlocks, tab: 'security' },
  ]
  return all.filter((item) => item.count > 0)
}
