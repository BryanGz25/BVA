import { effect } from '@angular/core'
import { useReducedMotion } from '../context/motion'

type PreviewFocusOptions = {
  /** Repite el desplazamiento cuando cambia (por ejemplo, de computadora a celular). */
  trigger?: () => unknown
  /** Sin zona: true vuelve al inicio del marco; false lo deja donde está. */
  resetWithoutZone?: boolean
}

/**
 * Lleva el marco de la vista previa hasta la zona que se está editando (data-zone="…").
 * Solo desplaza el marco, nunca la página completa.
 */
export function usePreviewFocus(
  frame: () => HTMLElement | null | undefined,
  zone: () => string | null,
  { trigger, resetWithoutZone = true }: PreviewFocusOptions = {},
) {
  const reduced = useReducedMotion()

  effect(() => {
    const el = frame()
    const current = zone()
    trigger?.()
    const smooth = !reduced()
    if (!el) return
    if (!current && !resetWithoutZone) return
    const target = current ? el.querySelector<HTMLElement>(`[data-zone="${current}"]`) : null
    const top = target ? target.offsetTop - 16 : 0
    el.scrollTo?.({ top: Math.max(top, 0), behavior: smooth ? 'smooth' : 'auto' })
  })
}
