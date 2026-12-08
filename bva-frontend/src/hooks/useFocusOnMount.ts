import { effect } from '@angular/core'

/**
 * Al aparecer, lleva el foco y la vista al elemento (por ejemplo, la confirmación que
 * reemplaza a un formulario): así el lector de pantalla lo anuncia y nadie queda a media página.
 */
export function useFocusOnMount(target: () => HTMLElement | null | undefined) {
  let done = false
  effect(() => {
    const el = target()
    if (!el || done) return
    done = true
    el.focus({ preventScroll: true })
    el.scrollIntoView?.({ block: 'start', behavior: 'smooth' })
  })
}
