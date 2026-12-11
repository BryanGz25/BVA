import { computed, effect, signal } from '@angular/core'
import { downloadExport, searchAdmin, type ExportKind, type SearchResults } from '../services/adminInsightsService'
import { saveFile } from '../utils/download'

const SEARCH_DELAY_MS = 250

/** Búsqueda general: espera a que se deje de escribir y descarta respuestas viejas. */
export function useAdminSearch() {
  const query = signal('')
  const results = signal<SearchResults | null>(null)
  const loading = signal(false)
  const failed = signal(false)

  effect((onCleanup) => {
    const q = query().trim()
    if (q.length < 2) {
      results.set(null)
      loading.set(false)
      return
    }
    const controller = new AbortController()
    loading.set(true)
    const timer = setTimeout(() => {
      searchAdmin(q, controller.signal)
        .then((data) => {
          results.set(data)
          failed.set(false)
        })
        .catch(() => !controller.signal.aborted && failed.set(true))
        .finally(() => !controller.signal.aborted && loading.set(false))
    }, SEARCH_DELAY_MS)
    onCleanup(() => {
      controller.abort()
      clearTimeout(timer)
    })
  })

  const total = computed(() => {
    const r = results()
    return r ? r.tenants.length + r.users.length + r.payments.length + r.requests.length : 0
  })
  return { query, results: results.asReadonly(), total, loading: loading.asReadonly(), failed: failed.asReadonly(), clear: () => query.set('') }
}

/** Exportar una tabla a CSV desde el panel. */
export function useCsvExport(kind: () => ExportKind) {
  const busy = signal(false)
  const failed = signal(false)
  const run = async () => {
    busy.set(true)
    failed.set(false)
    try {
      saveFile(await downloadExport(kind()), `${kind()}-${new Date().toISOString().slice(0, 10)}.csv`)
    } catch {
      failed.set(true)
    } finally {
      busy.set(false)
    }
  }
  return { busy: busy.asReadonly(), failed: failed.asReadonly(), run }
}
