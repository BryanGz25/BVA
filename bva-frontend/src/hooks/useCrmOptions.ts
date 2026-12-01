import { useEffect, useState } from 'react'
import type { CrmPage } from '../services/crmService'
import type { CrmField, CrmOption, CrmRow } from '../utils/crm'
import { useCrmLoad } from './useCrmLoad'

/** Opciones de una lista desplegable: fijas o pedidas a la API (solo registros activos). */
export function useCrmOptions(field: CrmField): CrmOption[] {
  const { data } = useCrmLoad<CrmPage>(field.source?.path ?? null)
  if (!field.source) return field.options ?? []
  const { label } = field.source
  return (data?.items ?? []).filter((row) => row.isActive !== false).map((row) => ({ value: String(row.id), label: label(row) }))
}

/** Búsqueda de clientes para citas, reservas, pedidos y cobros. */
export function useCustomerLookup() {
  const [search, setSearch] = useState('')
  const [q, setQ] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => setQ(search.trim()), 350)
    return () => clearTimeout(timer)
  }, [search])
  const { data } = useCrmLoad<{ items: CrmRow[] }>(`/customers/lookup${q ? `?q=${encodeURIComponent(q)}` : ''}`)
  return { search, setSearch, customers: data?.items ?? [] }
}

/** Productos activos para armar un pedido. */
export function useProductOptions() {
  const { data } = useCrmLoad<CrmPage>('/commerce/products?status=active&limit=100')
  return data?.items ?? []
}
