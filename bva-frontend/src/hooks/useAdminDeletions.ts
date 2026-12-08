import { effect, signal } from '@angular/core'
import { HttpError } from '../services/httpClient'
import { fetchDeletionRequests, resolveDeletionRequest, type AdminDeletionRequest } from '../services/adminService'
import { reportUnauthorized } from '../utils/sessionStore'
import { admin } from '../content/es'

/**
 * Bajas de cuenta en el panel (datos reales de la API): lista por estado, y completar o rechazar
 * con un segundo toque de confirmación. Completar anonimiza la cuenta en el servidor.
 */
export function useAdminDeletions() {
  const status = signal<'pending' | ''>('pending')
  const items = signal<AdminDeletionRequest[]>([])
  const loading = signal(true)
  const error = signal<string | null>(null)
  const asking = signal<{ id: AdminDeletionRequest['id']; action: 'completed' | 'rejected' } | null>(null)
  const tick = signal(0)

  effect((onCleanup) => {
    const current = status()
    tick()
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    loading.set(true)
    error.set(null)
    fetchDeletionRequests(current, controller.signal)
      .then((data) => items.set(data.items))
      .catch((e: unknown) => {
        if (controller.signal.aborted) return
        reportUnauthorized(e)
        error.set(e instanceof HttpError && e.status === 401 ? admin.deletions.noSession : admin.deletions.error)
      })
      .finally(() => !controller.signal.aborted && loading.set(false))
  })

  const ask = (id: AdminDeletionRequest['id'], action: 'completed' | 'rejected') => asking.set({ id, action })
  const cancel = () => asking.set(null)
  const confirm = async () => {
    const current = asking()
    if (!current) return
    try {
      await resolveDeletionRequest(current.id, current.action)
      tick.update((n) => n + 1)
    } catch (e) {
      reportUnauthorized(e)
      error.set((e instanceof HttpError && e.detail) || admin.deletions.error)
    } finally {
      asking.set(null)
    }
  }

  return { status, setStatus: (s: 'pending' | '') => status.set(s), items, loading, error, asking, ask, cancel, confirm, reload: () => tick.update((n) => n + 1) }
}
