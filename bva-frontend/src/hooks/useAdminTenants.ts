import { computed, linkedSignal, signal } from '@angular/core'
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
export function useAdminTenants(initialStatus: () => string | undefined = () => '') {
  const q = signal('')
  // El filtro de la URL solo se usa si es un estado conocido.
  const filters = linkedSignal<Record<TenantFilterKey, string>>(() => {
    const status = initialStatus() ?? ''
    return { ...NO_FILTERS, status: status in adminLive.tenantStatus ? status : '' }
  })
  const page = signal(1)
  const list = useResource((abort) => fetchTenants({ ...filters(), q: q().trim(), page: page() }, abort))
  const search = (value: string) => {
    q.set(value)
    page.set(1)
  }
  const setFilter = (key: TenantFilterKey, value: string) => {
    filters.update((current) => ({ ...current, [key]: value }))
    page.set(1)
  }
  const clear = () => {
    filters.set(NO_FILTERS)
    q.set('')
    page.set(1)
  }
  const active = computed(() => Object.entries(filters()).some(([key, value]) => key !== 'sort' && value !== '') || q() !== '')
  return {
    ...list, q, search, filters: filters.asReadonly(), setFilter, clear, active, page, setPage: (p: number) => page.set(p),
    pages: computed(() => Math.max(1, Math.ceil((list.data()?.total ?? 0) / 25))),
  }
}

/** Detalle de una empresa: estado, datos y módulos. Cada cambio se guarda y se vuelve a leer. */
export function useAdminTenant(id: () => Id) {
  const detail = useResource((abort) => fetchTenantDetail(id(), abort))
  const catalog = useResource(fetchModuleCatalog)
  const action = useAction(adminLive.saveError)

  const save = async (work: () => Promise<unknown>, done: string = adminLive.saved) => {
    const ok = await action.run(work, done)
    if (ok) detail.reload()
    return ok
  }

  // Al suspender o cancelar se guarda el motivo; al reactivar se limpia.
  const setStatus = (status: ApiTenantStatus, reason = '') =>
    save(
      () => updateTenant(id(), { status, statusReason: status === 'suspended' || status === 'cancelled' ? reason.trim() || null : null }),
      adminLive.detail.statusChanged(adminLive.tenantStatus[status]),
    )
  const saveData = (changes: TenantChanges) => save(() => updateTenant(id(), changes))
  const toggleModule = (key: string, enabled: boolean) => save(() => setTenantModules(id(), { [key]: enabled }))

  return { detail, catalog, state: action.state, busy: action.busy, setStatus, saveData, toggleModule }
}

/**
 * Licencias de agentes de una empresa: activar, renovar o terminar, con el plazo elegido.
 * `modules` solo sirve para volver a leer cuando se enciende o apaga el módulo de agentes.
 */
export function useAdminLicenses(id: () => Id, modules: () => string) {
  const licenses = useResource((abort) => {
    modules()
    return fetchLicenses(id(), abort)
  })
  const action = useAction(adminLive.saveError)
  const months = signal<number | null>(null)

  const set = async (code: string, on: boolean) => {
    if (await action.run(() => saveLicenses(id(), { [code]: on }, months()), adminLive.saved)) licenses.reload()
  }
  return { ...licenses, months, setMonths: (m: number | null) => months.set(m), set, state: action.state, busy: action.busy }
}

/** Resumen e historial (bitácora de esa empresa) para la pestaña «Resumen». */
export function useTenantSummary(id: () => Id) {
  const page = signal(1)
  const overview = useResource((abort) => fetchTenantOverview(id(), abort))
  const timeline = useResource((abort) => fetchAuditLogs({ action: '', tenantId: id(), page: page(), limit: 10 }, abort))
  return { overview, timeline, page, pages: computed(() => Math.max(1, Math.ceil((timeline.data()?.total ?? 0) / 10))) }
}
