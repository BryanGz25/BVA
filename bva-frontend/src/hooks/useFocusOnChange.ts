import { effect } from '@angular/core'

/**
 * Mueve el foco al elemento cuando cambia `key` (no la primera vez).
 * Sirve para que el lector de pantalla y el teclado sigan al paso nuevo del asistente.
 */
export function useFocusOnChange(target: () => HTMLElement | null | undefined, key: () => unknown) {
  let first = true
  effect(() => {
    key()
    if (first) {
      first = false
      return
    }
    const el = target()
    if (!el) return
    el.focus({ preventScroll: true })
    // Si el título quedó en la mitad de abajo (o fuera), se sube al inicio: así el paso nuevo
    // queda a la vista y no detrás de la barra fija. Respeta el `scroll-margin` del elemento.
    const { top } = el.getBoundingClientRect()
    if (top < 0 || top > window.innerHeight * 0.5) el.scrollIntoView?.({ block: 'start' })
  })
}
