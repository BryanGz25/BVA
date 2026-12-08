/**
 * Linterna que sigue al mouse: escribe --spot-x / --spot-y (en px) en el elemento y el estilo
 * recorta la oscuridad alrededor. En pantallas táctiles no se mueve: queda fija en el centro.
 * No dispara detección de cambios en cada movimiento: solo cambia dos variables CSS.
 */
export function useSpotlight() {
  const onPointerMove = (event: PointerEvent) => {
    const el = event.currentTarget as HTMLElement | null
    if (!el || event.pointerType !== 'mouse') return
    const box = el.getBoundingClientRect()
    el.style.setProperty('--spot-x', `${Math.round(event.clientX - box.left)}px`)
    el.style.setProperty('--spot-y', `${Math.round(event.clientY - box.top)}px`)
  }
  const onPointerLeave = (event: PointerEvent) => {
    const el = event.currentTarget as HTMLElement | null
    el?.style.removeProperty('--spot-x')
    el?.style.removeProperty('--spot-y')
  }
  return { onPointerMove, onPointerLeave }
}
