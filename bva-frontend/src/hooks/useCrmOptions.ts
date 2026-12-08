import { computed, effect, signal } from '@angular/core'
import type { CrmPage } from '../services/crmService'
import type { CrmField, CrmOption, CrmRow } from '../utils/crm'
import { useCrmLoad } from './useCrmLoad'

/** Opciones de una lista desplegable: fijas o pedidas a la API (solo registros activos). */
export function useCrmOptions(field: () => CrmField) {
  const { data } = useCrmLoad<CrmPage>(() => field().source?.path ?? null)
  return computed<CrmOption[]>(() => {
    const f = field()
    if (!f.source) return f.options ?? []
    const { label } = f.source
    return (data()?.items ?? []).filter((row) => row.isActive !== false).map((row) => ({ value: String(row.id), label: label(row) }))
  })
}

/** Búsqueda de clientes para citas, reservas, pedidos y cobros. */
export function useCustomerLookup() {
  const search = signal('')
  const q = signal('')
  effect((onCleanup) => {
    const value = search()
    const timer = setTimeout(() => q.set(value.trim()), 350)
    onCleanup(() => clearTimeout(timer))
  })
  const { data } = useCrmLoad<{ items: CrmRow[] }>(() => `/customers/lookup${q() ? `?q=${encodeURIComponent(q())}` : ''}`)
  return { search, customers: computed(() => data()?.items ?? []) }
}

/** Productos activos para armar un pedido. */
export function useProductOptions() {
  const { data } = useCrmLoad<CrmPage>(() => '/commerce/products?status=active&limit=100')
  return computed(() => data()?.items ?? [])
}
