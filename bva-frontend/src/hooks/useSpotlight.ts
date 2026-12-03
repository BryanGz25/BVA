import { useCallback, useRef, type PointerEvent } from 'react'

/**
 * Linterna que sigue al mouse: escribe --spot-x / --spot-y (en px) en el elemento y el estilo
 * recorta la oscuridad alrededor. En pantallas táctiles no se mueve: queda fija en el centro.
 * No vuelve a dibujar React en cada movimiento: solo cambia dos variables CSS.
 */
export function useSpotlight<T extends HTMLElement>() {
  const ref = useRef<T>(null)

  const onPointerMove = useCallback((event: PointerEvent<T>) => {
    const el = ref.current
    if (!el || event.pointerType !== 'mouse') return
    const box = el.getBoundingClientRect()
    el.style.setProperty('--spot-x', `${Math.round(event.clientX - box.left)}px`)
    el.style.setProperty('--spot-y', `${Math.round(event.clientY - box.top)}px`)
  }, [])

  const onPointerLeave = useCallback(() => {
    const el = ref.current
    if (!el) return
    el.style.removeProperty('--spot-x')
    el.style.removeProperty('--spot-y')
  }, [])

  return { ref, onPointerMove, onPointerLeave }
}
