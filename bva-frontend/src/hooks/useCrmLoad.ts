import { useCallback, useEffect, useState } from 'react'
import { crmGet } from '../services/crmService'

/** Pide un recurso del panel; sin ruta no pide nada. Conserva los datos anteriores mientras recarga. */
export function useCrmLoad<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(Boolean(path))
  const [error, setError] = useState(false)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!path) return undefined
    const controller = new AbortController()
    setLoading(true)
    setError(false)
    crmGet<T>(path, controller.signal)
      .then((value) => !controller.signal.aborted && setData(value))
      .catch(() => !controller.signal.aborted && setError(true))
      .finally(() => !controller.signal.aborted && setLoading(false))
    return () => controller.abort()
  }, [path, tick])

  const reload = useCallback(() => setTick((n) => n + 1), [])
  return { data, loading, error, reload }
}
