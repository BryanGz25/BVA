import { DestroyRef, effect, inject, untracked } from '@angular/core'
import { useDismissible } from './useWizardUi'
import { TOUR_START_EVENT } from './tourEvents'
import { useLocation } from './useRouter'
import { IS_BROWSER } from '../utils/browser'

/**
 * Aviso de cookies: se muestra en la primera página visitada. Como solo informa (no pide
 * permiso), se da por leído al cerrarlo, al pasar a otra página o al empezar un recorrido guiado.
 */
export function useCookieNotice() {
  const { visible, dismiss } = useDismissible('bva:aviso-cookies')
  const { pathname } = useLocation()
  const firstPath = untracked(pathname)

  effect(() => {
    if (pathname() !== firstPath && untracked(visible)) untracked(dismiss)
  })

  if (IS_BROWSER) {
    window.addEventListener(TOUR_START_EVENT, dismiss)
    inject(DestroyRef).onDestroy(() => window.removeEventListener(TOUR_START_EVENT, dismiss))
  }

  return { visible, dismiss }
}
