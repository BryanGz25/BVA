import { useEffect, useRef } from 'react'

/**
 * Al aparecer, lleva el foco y la vista al elemento (por ejemplo, la confirmación que
 * reemplaza a un formulario): así el lector de pantalla lo anuncia y nadie queda a media página.
 */
export function useFocusOnMount<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
    ref.current?.scrollIntoView?.({ block: 'start', behavior: 'smooth' })
  }, [])
  return ref
}
