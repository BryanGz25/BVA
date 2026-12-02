import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useFirstVisitOffer } from './useFirstVisitOffer'
import { useReducedMotion } from '../context/MotionContext'
import type { Box } from '../utils/tourPosition'
import type { TourStep } from '../content/es'

/** Se emite al empezar un recorrido (el aviso de cookies se aparta para no estorbar). */
export const TOUR_START_EVENT = 'bva:tour-start'

const findTarget =(target: string) => document.querySelector<HTMLElement>(`[data-tour="${target}"]`)

/**
 * Posición en pantalla del elemento `[data-tour=target]`. Al cambiar de destino lo desplaza a la
 * vista, y sigue su posición al hacer scroll o cambiar el tamaño de la ventana.
 */
export function useTargetBox(target: string | null): Box | null {
  const [box, setBox] = useState<Box | null>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    if (!target) {
      setBox(null)
      return undefined
    }
    const element = findTarget(target)
    if (!element) {
      setBox(null)
      return undefined
    }
    element.scrollIntoView?.({ block: 'center', behavior: reduced ? 'auto' : 'smooth' })
    let frame = 0
    const measure = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const r = element.getBoundingClientRect()
        // Solo la parte visible: un elemento más alto que la pantalla se recorta a ella.
        const top = Math.max(r.top, 0)
        const bottom = Math.min(r.bottom, window.innerHeight)
        setBox({ top, left: r.left, width: r.width, height: Math.max(bottom - top, 0) })
      })
    }
    measure()
    window.addEventListener('scroll', measure, { passive: true, capture: true })
    window.addEventListener('resize', measure)
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    observer?.observe(element)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', measure, { capture: true })
      window.removeEventListener('resize', measure)
      observer?.disconnect()
    }
  }, [target, reduced])

  return box
}

/**
 * Tamaño de la tarjeta del recorrido (cambia con cada texto) y foco en ella al cambiar de paso,
 * para que el teclado y el lector de pantalla la sigan.
 */
export function useTourCard(stepKey: unknown) {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 360, height: 220 })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    setSize({ width: el.offsetWidth, height: el.offsetHeight })
    el.focus({ preventScroll: true })
  }, [stepKey])
  return { ref, size }
}

/**
 * Recorrido guiado de un asistente: la invitación «¿Primera vez aquí?» (se muestra una sola vez
 * en todo el sitio y se recuerda en este navegador) y el paso actual del recorrido.
 */
export function useGuidedTour(steps: readonly TourStep[], storageKey: string) {
  const { visible: offerVisible, dismiss: dismissOffer } = useFirstVisitOffer(storageKey)
  const [index, setIndex] = useState<number | null>(null)
  const total = steps.length

  const start = useCallback(() => {
    dismissOffer()
    setIndex(0)
    window.dispatchEvent(new Event(TOUR_START_EVENT))
  }, [dismissOffer])
  const close = useCallback(() => setIndex(null), [])
  const next = useCallback(() => setIndex((i) => (i === null || i + 1 >= total ? null : i + 1)), [total])
  const back = useCallback(() => setIndex((i) => (i === null ? null : Math.max(i - 1, 0))), [])

  useEffect(() => {
    if (index === null) return undefined
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
      else if (event.key === 'ArrowRight') next()
      else if (event.key === 'ArrowLeft') back()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [index, close, next, back])

  return {
    offerVisible,
    dismissOffer,
    index,
    total,
    step: index === null ? null : (steps[index] ?? null),
    start,
    close,
    next,
    back,
  }
}

export type GuidedTourApi = ReturnType<typeof useGuidedTour>
