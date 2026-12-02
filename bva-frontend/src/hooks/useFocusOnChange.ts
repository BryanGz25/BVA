import { useEffect, useRef, type RefObject } from 'react'

/**
 * Mueve el foco al elemento cuando cambia `key` (no en el primer render).
 * Sirve para que el lector de pantalla y el teclado sigan al paso nuevo del asistente.
 */
export function useFocusOnChange(ref: RefObject<HTMLElement>, key: unknown) {
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    const el = ref.current
    if (!el) return
    el.focus({ preventScroll: true })
    // Si el título quedó en la mitad de abajo (o fuera), se sube al inicio: así el paso nuevo
    // queda a la vista y no detrás de la barra fija. Respeta el `scroll-margin` del elemento.
    const { top } = el.getBoundingClientRect()
    if (top < 0 || top > window.innerHeight * 0.5) el.scrollIntoView?.({ block: 'start' })
  }, [ref, key])
}
