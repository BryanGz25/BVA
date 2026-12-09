import { useCallback, useState } from 'react'
import { useAction, useResource } from './useResource'
import {
  fetchLicenses,
  fetchModuleCatalog,
  fetchTenantDetail,
  fetchTenantOverview,
  fetchTenants,
  saveLicenses,
  setTenantModules,
  updateTenant,
  type ApiTenantStatus,
  type Id,
  type TenantChanges,
  type TenantListFilters,
} from '../services/adminTenantService'
import { fetchAuditLogs } from '../services/adminSecurityService'
import { adminLive } from '../content/es'

export type TenantFilterKey = Exclude<keyof TenantListFilters, 'q' | 'page'>
const NO_FILTERS: Record<TenantFilterKey, string> = { status: '', industry: '', plan: '', billing: '', sort: '' }

/** Lista de empresas del servidor: búsqueda, filtros (estado, rubro, plan, cobro), orden y páginas. */
export function useAdminTenants(initialStatus = '') {
  const [q, setQ] = useState('')
  // ?filtro= de la URL solo se usa si es un estado conocido.
  const status = initialStatus in adminLive.tenantStatus ? initialStatus : ''
  const [filters, setFilters] = useState({ ...NO_FILTERS, status })
  const [page, setPage] = useState(1)
  const fetcher = useCallback((signal: AbortSignal) => fetchTenants({ ...filters, q: q.trim(), page }, signal), [q, filters, page])
  const list = useResource(fetcher)
  const search = useCallback((value: string) => {
    setQ(value)
    setPage(1)
  }, [])
  const setFilter = useCallback((key: TenantFilterKey, value: string) => {
    setFilters((current) => ({ ...current, [key]: value }))
    setPage(1)
  }, [])
  const clear = useCallback(() => {
    setFilters(NO_FILTERS)
    setQ('')
    setPage(1)
  }, [])
  const active = Object.entries(filters).some(([key, value]) => key !== 'sort' && value !== '') || q !== ''
  return { ...list, q, search, filters, setFilter, clear, active, page, setPage, pages: Math.max(1, Math.ceil((list.data?.total ?? 0) / 25)) }
}

/** Resumen e historial (bitácora de esa empresa) para la pestaña «Resumen». */
export function useTenantSummary(id: Id) {
  const overviewFetcher = useCallback((signal: AbortSignal) => fetchTenantOverview(id, signal), [id])
  const [page, setPage] = useState(1)
  const timelineFetcher = useCallback((signal: AbortSignal) => fetchAuditLogs({ action: '', tenantId: id, page, limit: 10 }, signal), [id, page])
  const overview = useResource(overviewFetcher)
  const timeline = useResource(timelineFetcher)
  return { overview, timeline, page, setPage, pages: Math.max(1, Math.ceil((timeline.data?.total ?? 0) / 10)) }
}

/** Detalle de una empresa: estado, datos y módulos. Cada cambio se guarda y se vuelve a leer. */
export function useAdminTenant(id: Id) {
  const detailFetcher = useCallback((signal: AbortSignal) => fetchTenantDetail(id, signal), [id])
  const detail = useResource(detailFetcher)
  const catalog = useResource(fetchModuleCatalog)
  const action = useAction(adminLive.saveError)

  const save = useCallback(
    async (work: () => Promise<unknown>, done: string = adminLive.saved) => {
      const ok = await action.run(work, done)
      if (ok) detail.reload()
      return ok
    },
    [action, detail],
  )

  // Al suspender o cancelar se guarda el motivo; al reactivar se limpia.
  const setStatus = (status: ApiTenantStatus, reason = '') =>
    save(
      () => updateTenant(id, { status, statusReason: status === 'suspended' || status === 'cancelled' ? reason.trim() || null : null }),
      adminLive.detail.statusChanged(adminLive.tenantStatus[status]),
    )
  const saveData = (changes: TenantChanges) => save(() => updateTenant(id, changes))
  const toggleModule = (key: string, enabled: boolean) => save(() => setTenantModules(id, { [key]: enabled }))

  return { detail, catalog, state: action.state, busy: action.busy, setStatus, saveData, toggleModule }
}

/**
 * Licencias de agentes de una empresa: activar, renovar o terminar, con el plazo elegido.
 * `modules` solo sirve para volver a leer cuando se enciende o apaga el módulo de agentes.
 */
export function useAdminLicenses(id: Id, modules: string) {
  const fetcher = useCallback(
    (signal: AbortSignal) => {
      void modules
      return fetchLicenses(id, signal)
    },
    [id, modules],
  )
  const licenses = useResource(fetcher)
  const action = useAction(adminLive.saveError)
  const [months, setMonths] = useState<number | null>(null)

  const set = async (code: string, on: boolean) => {
    if (await action.run(() => saveLicenses(id, { [code]: on }, months), adminLive.saved)) licenses.reload()
  }
  return { ...licenses, months, setMonths, set, state: action.state, busy: action.busy }
}
