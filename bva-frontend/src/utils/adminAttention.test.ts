import { describe, expect, it } from 'vitest'
import { attentionItems } from './adminAttention'
import type { AdminDashboard } from '../services/adminTenantService'

const base: AdminDashboard = {
  tenants: { total: 0, byStatus: {} },
  requests: { new: 0, open: 0 },
  campaigns: { active: 0 },
  security: { activeBlocks: 0, openSessions: 0, failedLogins24h: 0 },
  attention: { pendingPayments: 0, graceSubscriptions: 0, expiredSubscriptions: 0, pendingDeletions: 0, agentOrdersInReview: 0 },
  recentActivity: [],
}

describe('attentionItems', () => {
  it('sin pendientes no lista nada', () => {
    expect(attentionItems(base)).toEqual([])
  })

  it('lista solo lo pendiente con su sección y filtro', () => {
    const items = attentionItems({ ...base, requests: { new: 2, open: 4 }, attention: { ...base.attention, expiredSubscriptions: 1 } })
    expect(items).toEqual([
      { key: 'expiredSubscriptions', count: 1, tab: 'subscriptions', filter: 'expired' },
      { key: 'newRequests', count: 2, tab: 'requests', filter: 'new' },
    ])
  })
})
