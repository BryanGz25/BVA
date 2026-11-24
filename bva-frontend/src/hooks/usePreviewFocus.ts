import { useEffect, type RefObject } from 'react'
import { useReducedMotion } from '../context/MotionContext'

type PreviewFocusOptions = {
  /** Repite el desplazamiento cuando cambia (por ejemplo, de computadora a celular). */
  trigger?: unknown
  /** Sin zona: true vuelve al inicio del marco; false lo deja donde está. */
  resetWithoutZone?: boolean
}

/**
 * Lleva el marco de la vista previa hasta la zona que se está editando (data-zone="…").
 * Solo desplaza el marco, nunca la página completa.
 */
export function usePreviewFocus(
  frameRef: RefObject<HTMLElement>,
  zone: string | null,
  { trigger, resetWithoutZone = true }: PreviewFocusOptions = {},
) {
  const reduced = useReducedMotion()

  useEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    if (!zone && !resetWithoutZone) return
    const target = zone ? frame.querySelector<HTMLElement>(`[data-zone="${zone}"]`) : null
    const top = target ? target.offsetTop - 16 : 0
    frame.scrollTo?.({ top: Math.max(top, 0), behavior: reduced ? 'auto' : 'smooth' })
  }, [frameRef, zone, trigger, resetWithoutZone, reduced])
}
