import { effect, signal, untracked } from '@angular/core'
import { useFirstVisitOffer } from './useFirstVisitOffer'
import { useReducedMotion } from '../context/motion'
import { TOUR_START_EVENT } from './tourEvents'
import type { Box } from '../utils/tourPosition'
import type { TourStep } from '../content/es'
import { IS_BROWSER } from '../utils/browser'

export { TOUR_START_EVENT }

const findTarget = (target: string) => (IS_BROWSER ? document.querySelector<HTMLElement>(`[data-tour="${target}"]`) : null)

/**
 * Posición en pantalla del elemento `[data-tour=target]`. Al cambiar de destino lo desplaza a la
 * vista, y sigue su posición al hacer scroll o cambiar el tamaño de la ventana.
 */
export function useTargetBox(target: () => string | null) {
  const box = signal<Box | null>(null)
  const reduced = useReducedMotion()

  effect((onCleanup) => {
    const name = target()
    const isReduced = reduced()
    if (!name) {
      untracked(() => box.set(null))
      return
    }
    const element = findTarget(name)
    if (!element) {
      untracked(() => box.set(null))
      return
    }
    element.scrollIntoView?.({ block: 'center', behavior: isReduced ? 'auto' : 'smooth' })
    let frame = 0
    const measure = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const r = element.getBoundingClientRect()
        // Solo la parte visible: un elemento más alto que la pantalla se recorta a ella.
        const top = Math.max(r.top, 0)
        const bottom = Math.min(r.bottom, window.innerHeight)
        box.set({ top, left: r.left, width: r.width, height: Math.max(bottom - top, 0) })
      })
    }
    measure()
    window.addEventListener('scroll', measure, { passive: true, capture: true })
    window.addEventListener('resize', measure)
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    observer?.observe(element)
    onCleanup(() => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', measure, { capture: true })
      window.removeEventListener('resize', measure)
      observer?.disconnect()
    })
  })

  return box.asReadonly()
}

/**
 * Tamaño de la tarjeta del recorrido (cambia con cada texto) y foco en ella al cambiar de paso,
 * para que el teclado y el lector de pantalla la sigan.
 */
export function useTourCard(target: () => HTMLElement | null | undefined, stepKey: () => unknown) {
  const size = signal({ width: 360, height: 220 })
  effect(() => {
    stepKey()
    const el = target()
    if (!el) return
    untracked(() => size.set({ width: el.offsetWidth, height: el.offsetHeight }))
    el.focus({ preventScroll: true })
  })
  return { size: size.asReadonly() }
}

/**
 * Recorrido guiado de un asistente: la invitación «¿Primera vez aquí?» (se muestra una sola vez
 * en todo el sitio y se recuerda en este navegador) y el paso actual del recorrido.
 */
export function useGuidedTour(steps: readonly TourStep[], storageKey: string) {
  const { visible: offerVisible, dismiss: dismissOffer } = useFirstVisitOffer(storageKey)
  const index = signal<number | null>(null)
  const total = steps.length

  const start = () => {
    dismissOffer()
    index.set(0)
    if (IS_BROWSER) window.dispatchEvent(new Event(TOUR_START_EVENT))
  }
  const close = () => index.set(null)
  const next = () => index.update((i) => (i === null || i + 1 >= total ? null : i + 1))
  const back = () => index.update((i) => (i === null ? null : Math.max(i - 1, 0)))

  effect((onCleanup) => {
    if (index() === null || !IS_BROWSER) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
      else if (event.key === 'ArrowRight') next()
      else if (event.key === 'ArrowLeft') back()
    }
    window.addEventListener('keydown', onKey)
    onCleanup(() => window.removeEventListener('keydown', onKey))
  })

  return {
    offerVisible,
    dismissOffer,
    index: index.asReadonly(),
    total,
    step: () => {
      const i = index()
      return i === null ? null : (steps[i] ?? null)
    },
    start,
    close,
    next,
    back,
  }
}

export type GuidedTourApi = ReturnType<typeof useGuidedTour>
