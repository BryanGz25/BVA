import { useCallback, useEffect, useState } from 'react'
import { HttpError } from '../services/httpClient'

export type Resource<T> = { data: T | null; loading: boolean; error: boolean | string; reload: () => void }

/** Carga un recurso con estados de carga y error y permite recargarlo. `fetcher` debe ser estable. */
export function useResource<T>(fetcher: (signal: AbortSignal) => Promise<T>): Resource<T> {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<boolean | string>(false)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(false)
    fetcher(controller.signal)
      .then((value) => !controller.signal.aborted && setData(value))
      .catch((reason: unknown) => !controller.signal.aborted && setError(reason instanceof HttpError && reason.status === 429 ? reason.detail ?? true : true))
      .finally(() => !controller.signal.aborted && setLoading(false))
    return () => controller.abort()
  }, [fetcher, tick])

  const reload = useCallback(() => setTick((n) => n + 1), [])
  return { data, loading, error, reload }
}

export type ActionState = { status: 'idle' | 'sending' | 'ok' | 'error'; message: string }

/**
 * Ejecuta un cambio en el servidor y expone su estado. Devuelve true si se guardó; si falla,
 * muestra el motivo que envía el servidor o el texto de respaldo.
 */
export function useAction(fallback: string) {
  const [state, setState] = useState<ActionState>({ status: 'idle', message: '' })

  const run = useCallback(
    async (work: () => Promise<unknown>, done = ''): Promise<boolean> => {
      setState({ status: 'sending', message: '' })
      try {
        await work()
        setState({ status: 'ok', message: done })
        return true
      } catch (error) {
        setState({ status: 'error', message: (error instanceof HttpError && error.detail) || fallback })
        return false
      }
    },
    [fallback],
  )

  const fail = useCallback((message: string) => setState({ status: 'error', message }), [])
  return { state, busy: state.status === 'sending', run, fail }
}
