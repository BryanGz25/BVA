import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { useDismissible } from './useWizardUi'
import { TOUR_START_EVENT } from './useGuidedTour'

/**
 * Aviso de cookies: se muestra en la primera página visitada. Como solo informa (no pide
 * permiso), se da por leído al cerrarlo, al pasar a otra página o al empezar un recorrido guiado.
 */
export function useCookieNotice() {
  const { visible, dismiss } = useDismissible('bva:aviso-cookies')
  const { pathname } = useLocation()
  const firstPath = useRef(pathname)

  useEffect(() => {
    if (visible && pathname !== firstPath.current) dismiss()
  }, [pathname, visible, dismiss])

  useEffect(() => {
    if (!visible) return undefined
    window.addEventListener(TOUR_START_EVENT, dismiss)
    return () => window.removeEventListener(TOUR_START_EVENT, dismiss)
  }, [visible, dismiss])

  return { visible, dismiss }
}
