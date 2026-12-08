import { computed } from '@angular/core'
import { useSearchParams } from './useRouter'

/**
 * Pestaña activa guardada en la URL (?tab=…): recargar la conserva, Atrás vuelve a la anterior y
 * se puede enlazar. La pestaña inicial no lleva parámetro; un valor desconocido cae en ella.
 * `allowed` es un getter porque las pestañas dependen de la sesión, que llega después.
 */
export function useTabParam<T extends string>(allowed: () => readonly T[], fallback: T, key = 'tab') {
  const search = useSearchParams()
  const current = computed<T>(() => {
    const value = search.params().get(key) as T | null
    return value && allowed().includes(value) ? value : fallback
  })
  const select = (tab: T) => {
    const next = new URLSearchParams(search.params())
    if (tab === fallback) next.delete(key)
    else next.set(key, tab)
    search.set(next)
  }
  return [current, select] as const
}
