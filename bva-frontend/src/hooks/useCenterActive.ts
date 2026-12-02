import { useEffect, useRef } from 'react'
import { useReducedMotion } from '../context/MotionContext'

/**
 * En una fila con desplazamiento lateral, deja a la vista el elemento `[aria-current]` cada vez
 * que cambia `key`. Mueve solo la fila (scrollLeft), nunca la página.
 */
export function useCenterActive<T extends HTMLElement>(key: unknown) {
  const ref = useRef<T>(null)
  const reduced = useReducedMotion()
  useEffect(() => {
    const row = ref.current
    const active = row?.querySelector<HTMLElement>('[aria-current]')
    if (!row || !active) return
    // Posición medida contra la propia fila: `offsetLeft` se mide contra otro ancestro y corría la fila.
    const offset = active.getBoundingClientRect().left - row.getBoundingClientRect().left + row.scrollLeft
    const left = offset - (row.clientWidth - active.offsetWidth) / 2
    row.scrollTo?.({ left: Math.max(left, 0), behavior: reduced ? 'auto' : 'smooth' })
  }, [key, reduced])
  return ref
}
