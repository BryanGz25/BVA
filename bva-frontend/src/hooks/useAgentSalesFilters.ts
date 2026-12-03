import { useState } from 'react'
import type { Id } from '../services/adminTenantService'

/** Filtros de «Venta de agentes» y la suscripción que espera confirmación para pausarse. */
export function useAgentSalesFilters(initialOrderStatus = '') {
  const [company, setCompany] = useState('')
  const [subscriptionStatus, setSubscriptionStatus] = useState('')
  const [orderStatus, setOrderStatus] = useState(initialOrderStatus)
  const [pausing, setPausing] = useState<Id | null>(null)
  return {
    company,
    setCompany,
    subscriptionStatus,
    setSubscriptionStatus,
    orderStatus,
    setOrderStatus,
    pausing,
    setPausing,
  }
}
export type AgentSalesFilters = ReturnType<typeof useAgentSalesFilters>
