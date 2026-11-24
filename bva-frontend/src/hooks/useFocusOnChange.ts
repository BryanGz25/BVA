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
    ref.current?.focus({ preventScroll: true })
    ref.current?.scrollIntoView?.({ block: 'nearest' })
  }, [ref, key])
}
