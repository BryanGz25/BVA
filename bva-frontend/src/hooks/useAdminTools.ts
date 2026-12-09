import { useCallback, useEffect, useState } from 'react'
import { downloadExport, searchAdmin, type ExportKind, type SearchResults } from '../services/adminInsightsService'
import { saveFile } from '../utils/download'

const SEARCH_DELAY_MS = 250

/** Búsqueda general: espera a que se deje de escribir y descarta respuestas viejas. */
export function useAdminSearch() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResults | null>(null)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const q = query.trim()
    if (q.length < 2) {
      setResults(null)
      setLoading(false)
      return
    }
    const controller = new AbortController()
    setLoading(true)
    const timer = window.setTimeout(() => {
      searchAdmin(q, controller.signal)
        .then((data) => {
          setResults(data)
          setFailed(false)
        })
        .catch(() => !controller.signal.aborted && setFailed(true))
        .finally(() => !controller.signal.aborted && setLoading(false))
    }, SEARCH_DELAY_MS)
    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [query])

  const clear = useCallback(() => setQuery(''), [])
  const total = results ? results.tenants.length + results.users.length + results.payments.length + results.requests.length : 0
  return { query, setQuery, results, total, loading, failed, clear }
}

/** Exportar una tabla a CSV desde el panel. */
export function useCsvExport(kind: ExportKind) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const run = useCallback(async () => {
    setBusy(true)
    setFailed(false)
    try {
      saveFile(await downloadExport(kind), `${kind}-${new Date().toISOString().slice(0, 10)}.csv`)
    } catch {
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }, [kind])
  return { busy, failed, run }
}
