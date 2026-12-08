import { computed, signal } from '@angular/core'
import type { DemoTenant } from '../config/adminDemo'
import { subscriptionState, type Payment, type PaymentStatus, type SubscriptionState } from '../utils/adminBilling'

export type KindFilter = 'todas' | DemoTenant['kind']

/** Búsqueda por nombre o correo y filtro por tipo de página en la lista de empresas. */
export function useCompanyFilter(tenants: () => readonly DemoTenant[]) {
  const query = signal('')
  const kind = signal<KindFilter>('todas')
  const list = computed(() => {
    const q = query().trim().toLowerCase()
    return tenants().filter(
      (t) => (kind() === 'todas' || t.kind === kind()) && (!q || t.name.toLowerCase().includes(q) || t.email.includes(q)),
    )
  })
  const counts = computed(() => ({
    todas: tenants().length,
    blanca: tenants().filter((t) => t.kind === 'blanca').length,
    modular: tenants().filter((t) => t.kind === 'modular').length,
  }))
  return { query, setQuery: (v: string) => query.set(v), kind, setKind: (v: KindFilter) => kind.set(v), list, counts }
}

export type SubscriptionFilter = 'todas' | SubscriptionState

/** Filtro de suscripciones por estado (al día, por vencer, vencida, en prueba, suspendida). */
export function useSubscriptionFilter(tenants: () => readonly DemoTenant[], today: () => string) {
  const filter = signal<SubscriptionFilter>('todas')
  const rows = computed(() => tenants().map((t) => ({ tenant: t, state: subscriptionState(t, today()) })))
  const count = (f: SubscriptionFilter) => (f === 'todas' ? rows().length : rows().filter((r) => r.state === f).length)
  const visible = computed(() => (filter() === 'todas' ? rows() : rows().filter((r) => r.state === filter())))
  return { filter, setFilter: (f: SubscriptionFilter) => filter.set(f), rows, visible, count }
}

export type PaymentFilter = 'todos' | PaymentStatus

/** Filtro del historial de pagos por estado. */
export function usePaymentFilter(payments: () => readonly Payment[]) {
  const filter = signal<PaymentFilter>('todos')
  const count = (f: PaymentFilter) => (f === 'todos' ? payments().length : payments().filter((p) => p.status === f).length)
  const visible = computed(() => (filter() === 'todos' ? payments() : payments().filter((p) => p.status === filter())))
  return { filter, setFilter: (f: PaymentFilter) => filter.set(f), visible, count }
}
