import { effect } from '@angular/core'
import { useReducedMotion } from '../context/motion'

/**
 * En una fila con desplazamiento lateral, deja a la vista el elemento `[aria-current]` cada vez
 * que cambia `key`. Mueve solo la fila (scrollLeft), nunca la página.
 */
export function useCenterActive(target: () => HTMLElement | null | undefined, key: () => unknown) {
  const reduced = useReducedMotion()
  effect(() => {
    key()
    const row = target()
    const active = row?.querySelector<HTMLElement>('[aria-current]')
    if (!row || !active) return
    // Posición medida contra la propia fila: `offsetLeft` se mide contra otro ancestro y corría la fila.
    const offset = active.getBoundingClientRect().left - row.getBoundingClientRect().left + row.scrollLeft
    const left = offset - (row.clientWidth - active.offsetWidth) / 2
    row.scrollTo?.({ left: Math.max(left, 0), behavior: reduced() ? 'auto' : 'smooth' })
  })
}
