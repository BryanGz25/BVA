import { useCallback, useEffect, useState } from 'react'
import { HttpError } from '../services/httpClient'
import { fetchDeletionRequests, resolveDeletionRequest, type AdminDeletionRequest } from '../services/adminService'
import { reportUnauthorized } from '../utils/sessionStore'
import { admin } from '../content/es'

/**
 * Bajas de cuenta en el panel (datos reales de la API): lista por estado, y completar o rechazar
 * con un segundo toque de confirmación. Completar anonimiza la cuenta en el servidor.
 */
export function useAdminDeletions() {
  const [status, setStatus] = useState<'pending' | ''>('pending')
  const [items, setItems] = useState<AdminDeletionRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [asking, setAsking] = useState<{ id: AdminDeletionRequest['id']; action: 'completed' | 'rejected' } | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    fetchDeletionRequests(status, controller.signal)
      .then((data) => setItems(data.items))
      .catch((e: unknown) => {
        if (controller.signal.aborted) return
        reportUnauthorized(e)
        setError(e instanceof HttpError && e.status === 401 ? admin.deletions.noSession : admin.deletions.error)
      })
      .finally(() => !controller.signal.aborted && setLoading(false))
    return () => controller.abort()
  }, [status, tick])

  const ask = useCallback((id: AdminDeletionRequest['id'], action: 'completed' | 'rejected') => setAsking({ id, action }), [])
  const cancel = useCallback(() => setAsking(null), [])
  const confirm = useCallback(async () => {
    if (!asking) return
    try {
      await resolveDeletionRequest(asking.id, asking.action)
      setTick((n) => n + 1)
    } catch (e) {
      reportUnauthorized(e)
      setError((e instanceof HttpError && e.detail) || admin.deletions.error)
    } finally {
      setAsking(null)
    }
  }, [asking])

  return { status, setStatus, items, loading, error, asking, ask, cancel, confirm, reload: () => setTick((n) => n + 1) }
}
