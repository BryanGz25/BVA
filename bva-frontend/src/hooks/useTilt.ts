import { useCallback, useRef, type PointerEvent } from 'react'
import { useReducedMotion } from '../context/MotionContext'

const MAX_DEG = 7

/**
 * Inclinación 3D que sigue al puntero (solo mouse, nunca en pantallas táctiles ni con
 * "reducir movimiento"). Escribe --tilt-x / --tilt-y en el elemento; el estilo las lee.
 */
export function useTilt<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const reduced = useReducedMotion()

  const onPointerMove = useCallback(
    (event: PointerEvent<T>) => {
      const el = ref.current
      if (!el || reduced || event.pointerType !== 'mouse') return
      const box = el.getBoundingClientRect()
      const x = (event.clientX - box.left) / box.width - 0.5
      const y = (event.clientY - box.top) / box.height - 0.5
      el.style.setProperty('--tilt-x', `${(-y * MAX_DEG).toFixed(2)}deg`)
      el.style.setProperty('--tilt-y', `${(x * MAX_DEG).toFixed(2)}deg`)
      el.style.setProperty('--glare-x', `${((x + 0.5) * 100).toFixed(0)}%`)
    },
    [reduced],
  )

  const onPointerLeave = useCallback(() => {
    const el = ref.current
    if (!el) return
    el.style.setProperty('--tilt-x', '0deg')
    el.style.setProperty('--tilt-y', '0deg')
  }, [])

  return { ref, onPointerMove, onPointerLeave }
}
