import { linkedSignal, signal } from '@angular/core'
import type { Id } from '../services/adminTenantService'

/** Filtros de «Venta de agentes» y la suscripción que espera confirmación para pausarse. */
export function useAgentSalesFilters(initialOrderStatus: () => string | undefined) {
  const company = signal('')
  const subscriptionStatus = signal('')
  const orderStatus = linkedSignal(() => initialOrderStatus() ?? '')
  const pausing = signal<Id | null>(null)
  return {
    company,
    setCompany: (v: string) => company.set(v),
    subscriptionStatus,
    setSubscriptionStatus: (v: string) => subscriptionStatus.set(v),
    orderStatus,
    setOrderStatus: (v: string) => orderStatus.set(v),
    pausing,
    setPausing: (v: Id | null) => pausing.set(v),
  }
}
export type AgentSalesFilters = ReturnType<typeof useAgentSalesFilters>
