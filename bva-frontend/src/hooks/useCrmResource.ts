import { effect, signal } from '@angular/core'
import { crm, logisticsRoute } from '../content/es'
import { crmCsv, crmSend, type CrmPage } from '../services/crmService'
import { HttpError } from '../services/httpClient'
import { listQuery, NO_FILTERS, type CrmAction, type CrmFilters, type CrmResource, type CrmRow } from '../utils/crm'
import { useCrmLoad } from './useCrmLoad'

export type CrmOpen = { type: 'create' } | { type: 'action'; action: CrmAction; row: CrmRow } | null
export type CrmNotice = { tone: 'ok' | 'error'; message: string } | null

const messageOf = (error: unknown, fallback: string) => (error instanceof HttpError && error.detail) || fallback

/** Estado de una lista del panel: filtros, página, panel abierto, acciones y exportación. */
export function useCrmResource(resource: () => CrmResource) {
  const filters = signal<CrmFilters>({ ...NO_FILTERS })
  const search = signal('')
  const open = signal<CrmOpen>(null)
  const notice = signal<CrmNotice>(null)
  const exporting = signal(false)
  // Cuenta los cambios guardados, para refrescar los resúmenes de la lista (embudo, stock bajo).
  const version = signal(0)
  const list = useCrmLoad<CrmPage>(() => `${resource().path}${listQuery(filters(), resource().dates)}`)

  // La búsqueda espera a que se deje de escribir.
  effect((onCleanup) => {
    const q = search()
    const timer = setTimeout(() => filters.update((f) => (f.q === q ? f : { ...f, q, page: 1 })), 350)
    onCleanup(() => clearTimeout(timer))
  })

  const filter = (key: 'status' | 'from' | 'to', value: string) => filters.update((f) => ({ ...f, [key]: value, page: 1 }))
  const setPage = (page: number) => filters.update((f) => ({ ...f, page }))
  const close = () => open.set(null)
  const show = (next: CrmOpen) => {
    notice.set(null)
    open.set(next)
  }

  const done = () => {
    open.set(null)
    notice.set({ tone: 'ok', message: crm.saved })
    version.update((n) => n + 1)
    list.reload()
  }

  const send = async (action: CrmAction, row: CrmRow) => {
    if (action.kind !== 'send') return
    try {
      await crmSend(action.method, action.path(row), action.body)
      done()
      if (action.method === 'DELETE' && action.path(row).startsWith('/logistics/')) notice.set({ tone: 'ok', message: logisticsRoute.removed })
    } catch (error) {
      open.set(null)
      notice.set({ tone: 'error', message: messageOf(error, crm.failed) })
    }
  }

  const run = (action: CrmAction, row: CrmRow) => {
    if (action.kind === 'send' && !action.confirm) void send(action, row)
    else show({ type: 'action', action, row })
  }

  const exportCsv = async () => {
    exporting.set(true)
    try {
      const r = resource()
      const blob = await crmCsv(`${r.path}${listQuery({ ...filters(), page: 1 }, r.dates)}`)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      const name = crm.resources[r.key].title.toLowerCase().replace(/\s+/g, '-')
      link.download = `${name}-${new Date().toISOString().slice(0, 10)}.csv`
      link.click()
      // Revocar al instante puede cancelar la descarga en algunos navegadores.
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (error) {
      notice.set({ tone: 'error', message: messageOf(error, crm.exportFailed) })
    } finally {
      exporting.set(false)
    }
  }

  return {
    list,
    filters: filters.asReadonly(),
    search,
    filter,
    setPage,
    open: open.asReadonly(),
    show,
    close,
    run,
    send,
    done,
    notice: notice.asReadonly(),
    version: version.asReadonly(),
    exporting: exporting.asReadonly(),
    exportCsv,
  }
}

export type CrmResourceState = ReturnType<typeof useCrmResource>
