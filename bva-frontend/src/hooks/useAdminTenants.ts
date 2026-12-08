import { computed, signal } from '@angular/core'
import { useAction, useResource } from './useResource'
import {
  fetchLicenses,
  fetchModuleCatalog,
  fetchTenantDetail,
  fetchTenants,
  saveLicenses,
  setTenantModules,
  updateTenant,
  type ApiTenant,
  type ApiTenantStatus,
  type Id,
} from '../services/adminTenantService'
import { adminLive } from '../content/es'

/** Lista de empresas del servidor con búsqueda, filtro por estado y páginas. */
export function useAdminTenants() {
  const q = signal('')
  const status = signal('')
  const page = signal(1)
  const list = useResource((abort) => fetchTenants({ q: q().trim(), status: status(), page: page() }, abort))
  const search = (value: string) => {
    q.set(value)
    page.set(1)
  }
  const filter = (value: string) => {
    status.set(value)
    page.set(1)
  }
  return { ...list, q, search, status, filter, page, setPage: (p: number) => page.set(p), pages: computed(() => Math.max(1, Math.ceil((list.data()?.total ?? 0) / 25))) }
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

  const setStatus = (status: ApiTenantStatus) =>
    save(() => updateTenant(id(), { status }), adminLive.detail.statusChanged(adminLive.tenantStatus[status]))
  const saveData = (changes: Pick<ApiTenant, 'name' | 'industry' | 'primaryColor'>) => save(() => updateTenant(id(), changes))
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
