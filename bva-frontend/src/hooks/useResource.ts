import { effect, signal } from '@angular/core'
import { HttpError } from '../services/httpClient'
import { IS_BROWSER } from '../utils/browser'

export type Resource<T> = {
  data: () => T | null
  loading: () => boolean
  error: () => boolean | string
  reload: () => void
}

/**
 * Carga un recurso con estados de carga y error y permite recargarlo. Se llama en un contexto de
 * inyección. `fetcher` puede leer señales: si cambian, vuelve a cargar.
 *
 * Al prerenderizar no se consulta la API: el HTML sale en estado «cargando» (con su skeleton) y el
 * navegador, al hidratar, empieza igual y trae los datos. Así ambos HTML coinciden y nada queda viejo.
 */
export function useResource<T>(fetcher: (signal: AbortSignal) => Promise<T>): Resource<T> {
  const data = signal<T | null>(null)
  const loading = signal(true)
  const error = signal<boolean | string>(false)
  const tick = signal(0)

  effect((onCleanup) => {
    tick()
    if (!IS_BROWSER) return
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    loading.set(true)
    error.set(false)
    fetcher(controller.signal)
      .then((value) => !controller.signal.aborted && data.set(value))
      .catch(
        (reason: unknown) =>
          !controller.signal.aborted && error.set(reason instanceof HttpError && reason.status === 429 ? (reason.detail ?? true) : true),
      )
      .finally(() => !controller.signal.aborted && loading.set(false))
  })

  return { data, loading, error, reload: () => tick.update((n) => n + 1) }
}

export type ActionState = { status: 'idle' | 'sending' | 'ok' | 'error'; message: string }

/**
 * Ejecuta un cambio en el servidor y expone su estado. `run` devuelve true si se guardó; si falla,
 * muestra el motivo que envía el servidor o el texto de respaldo.
 */
export function useAction(fallback: string) {
  const state = signal<ActionState>({ status: 'idle', message: '' })

  const run = async (work: () => Promise<unknown>, done = ''): Promise<boolean> => {
    state.set({ status: 'sending', message: '' })
    try {
      await work()
      state.set({ status: 'ok', message: done })
      return true
    } catch (error) {
      state.set({ status: 'error', message: (error instanceof HttpError && error.detail) || fallback })
      return false
    }
  }

  const fail = (message: string) => state.set({ status: 'error', message })
  return { state: state.asReadonly(), busy: () => state().status === 'sending', run, fail }
}
