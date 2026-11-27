import { useMemo, useState } from 'react'
import type { DemoTenant } from '../config/adminDemo'
import {
  subscriptionState,
  type Payment,
  type PaymentStatus,
  type SubscriptionState,
} from '../utils/adminBilling'

export type KindFilter = 'todas' | DemoTenant['kind']

/** Búsqueda por nombre o correo y filtro por tipo de página en la lista de empresas. */
export function useCompanyFilter(tenants: readonly DemoTenant[]) {
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<KindFilter>('todas')
  const list = useMemo(() => {
    const q = query.trim().toLowerCase()
    return tenants.filter(
      (t) =>
        (kind === 'todas' || t.kind === kind) &&
        (!q || t.name.toLowerCase().includes(q) || t.email.includes(q)),
    )
  }, [tenants, query, kind])
  const counts = {
    todas: tenants.length,
    blanca: tenants.filter((t) => t.kind === 'blanca').length,
    modular: tenants.filter((t) => t.kind === 'modular').length,
  }
  return { query, setQuery, kind, setKind, list, counts }
}

export type SubscriptionFilter = 'todas' | SubscriptionState

/** Filtro de suscripciones por estado (al día, por vencer, vencida, en prueba, suspendida). */
export function useSubscriptionFilter(tenants: readonly DemoTenant[], today: string) {
  const [filter, setFilter] = useState<SubscriptionFilter>('todas')
  const rows = useMemo(
    () => tenants.map((t) => ({ tenant: t, state: subscriptionState(t, today) })),
    [tenants, today],
  )
  const count = (f: SubscriptionFilter) =>
    f === 'todas' ? rows.length : rows.filter((r) => r.state === f).length
  const visible = filter === 'todas' ? rows : rows.filter((r) => r.state === filter)
  return { filter, setFilter, rows, visible, count }
}

export type PaymentFilter = 'todos' | PaymentStatus

/** Filtro del historial de pagos por estado. */
export function usePaymentFilter(payments: readonly Payment[]) {
  const [filter, setFilter] = useState<PaymentFilter>('todos')
  const count = (f: PaymentFilter) =>
    f === 'todos' ? payments.length : payments.filter((p) => p.status === f).length
  const visible = filter === 'todos' ? payments : payments.filter((p) => p.status === filter)
  return { filter, setFilter, visible, count }
}
