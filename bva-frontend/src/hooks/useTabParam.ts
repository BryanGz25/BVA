import { useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'

/**
 * Pestaña activa guardada en la URL (?tab=…): recargar la conserva, Atrás vuelve a la anterior y
 * se puede enlazar. La pestaña inicial no lleva parámetro; un valor desconocido cae en ella.
 */
export function useTabParam<T extends string>(allowed: readonly T[], fallback: T, key = 'tab') {
  const [params, setParams] = useSearchParams()
  const value = params.get(key) as T | null
  const current = value && allowed.includes(value) ? value : fallback

  const select = useCallback(
    (tab: T) => {
      setParams((previous) => {
        const next = new URLSearchParams(previous)
        if (tab === fallback) next.delete(key)
        else next.set(key, tab)
        return next
      })
    },
    [setParams, fallback, key],
  )

  return [current, select] as const
}
