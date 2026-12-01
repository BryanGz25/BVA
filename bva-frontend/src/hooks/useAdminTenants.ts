import { useCallback, useState } from 'react'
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
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const fetcher = useCallback((signal: AbortSignal) => fetchTenants({ q: q.trim(), status, page }, signal), [q, status, page])
  const list = useResource(fetcher)
  const search = useCallback((value: string) => {
    setQ(value)
    setPage(1)
  }, [])
  const filter = useCallback((value: string) => {
    setStatus(value)
    setPage(1)
  }, [])
  return { ...list, q, search, status, filter, page, setPage, pages: Math.max(1, Math.ceil((list.data?.total ?? 0) / 25)) }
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

  const setStatus = (status: ApiTenantStatus) =>
    save(() => updateTenant(id, { status }), adminLive.detail.statusChanged(adminLive.tenantStatus[status]))
  const saveData = (changes: Pick<ApiTenant, 'name' | 'industry' | 'primaryColor'>) => save(() => updateTenant(id, changes))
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
