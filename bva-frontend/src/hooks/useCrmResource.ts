import { useCallback, useEffect, useState } from 'react'
import { crm, logisticsRoute } from '../content/es'
import { crmCsv, crmSend, type CrmPage } from '../services/crmService'
import { HttpError } from '../services/httpClient'
import { listQuery, NO_FILTERS, type CrmAction, type CrmFilters, type CrmResource, type CrmRow } from '../utils/crm'
import { useCrmLoad } from './useCrmLoad'

export type CrmOpen = { type: 'create' } | { type: 'action'; action: CrmAction; row: CrmRow } | null
export type CrmNotice = { tone: 'ok' | 'error'; message: string } | null

const messageOf = (error: unknown, fallback: string) => (error instanceof HttpError && error.detail) || fallback

/** Estado de una lista del panel: filtros, página, panel abierto, acciones y exportación. */
export function useCrmResource(resource: CrmResource) {
  const [filters, setFilters] = useState<CrmFilters>(NO_FILTERS)
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState<CrmOpen>(null)
  const [notice, setNotice] = useState<CrmNotice>(null)
  const [exporting, setExporting] = useState(false)
  // Cuenta los cambios guardados, para refrescar los resúmenes de la lista (embudo, stock bajo).
  const [version, setVersion] = useState(0)
  const list = useCrmLoad<CrmPage>(`${resource.path}${listQuery(filters, resource.dates)}`)

  // La búsqueda espera a que se deje de escribir.
  useEffect(() => {
    const timer = setTimeout(() => setFilters((f) => (f.q === search ? f : { ...f, q: search, page: 1 })), 350)
    return () => clearTimeout(timer)
  }, [search])

  const filter = useCallback((key: 'status' | 'from' | 'to', value: string) => setFilters((f) => ({ ...f, [key]: value, page: 1 })), [])
  const setPage = useCallback((page: number) => setFilters((f) => ({ ...f, page })), [])
  const close = useCallback(() => setOpen(null), [])
  const show = useCallback((next: CrmOpen) => {
    setNotice(null)
    setOpen(next)
  }, [])

  const { reload } = list
  const done = useCallback(() => {
    setOpen(null)
    setNotice({ tone: 'ok', message: crm.saved })
    setVersion((n) => n + 1)
    reload()
  }, [reload])

  const send = useCallback(
    async (action: CrmAction, row: CrmRow) => {
      if (action.kind !== 'send') return
      try {
        await crmSend(action.method, action.path(row), action.body)
        done()
        if (action.method === 'DELETE' && action.path(row).startsWith('/logistics/')) setNotice({ tone: 'ok', message: logisticsRoute.removed })
      } catch (error) {
        setOpen(null)
        setNotice({ tone: 'error', message: messageOf(error, crm.failed) })
      }
    },
    [done],
  )

  const run = useCallback(
    (action: CrmAction, row: CrmRow) => {
      if (action.kind === 'send' && !action.confirm) void send(action, row)
      else show({ type: 'action', action, row })
    },
    [send, show],
  )

  const exportCsv = useCallback(async () => {
    setExporting(true)
    try {
      const blob = await crmCsv(`${resource.path}${listQuery({ ...filters, page: 1 }, resource.dates)}`)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      const name = crm.resources[resource.key].title.toLowerCase().replace(/\s+/g, '-')
      link.download = `${name}-${new Date().toISOString().slice(0, 10)}.csv`
      link.click()
      // Revocar al instante puede cancelar la descarga en algunos navegadores.
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (error) {
      setNotice({ tone: 'error', message: messageOf(error, crm.exportFailed) })
    } finally {
      setExporting(false)
    }
  }, [filters, resource])

  return { list, filters, search, setSearch, filter, setPage, open, show, close, run, send, done, notice, version, exporting, exportCsv }
}

export type CrmResourceState = ReturnType<typeof useCrmResource>
