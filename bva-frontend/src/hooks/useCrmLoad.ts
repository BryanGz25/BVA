import { effect, signal } from '@angular/core'
import { crmGet } from '../services/crmService'

/** Pide un recurso del panel; sin ruta no pide nada. Conserva los datos anteriores mientras recarga. */
export function useCrmLoad<T>(path: () => string | null) {
  const data = signal<T | null>(null)
  // No se lee `path()` aquí: puede depender de entradas del componente, que aún no existen al crearlo.
  const loading = signal(true)
  const error = signal(false)
  const tick = signal(0)

  effect((onCleanup) => {
    tick()
    const current = path()
    if (!current) {
      loading.set(false)
      return
    }
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    loading.set(true)
    error.set(false)
    crmGet<T>(current, controller.signal)
      .then((value) => !controller.signal.aborted && data.set(value))
      .catch(() => !controller.signal.aborted && error.set(true))
      .finally(() => !controller.signal.aborted && loading.set(false))
  })

  return { data: data.asReadonly(), loading: loading.asReadonly(), error: error.asReadonly(), reload: () => tick.update((n) => n + 1) }
}
