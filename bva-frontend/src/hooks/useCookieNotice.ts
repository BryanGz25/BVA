import { DestroyRef, effect, inject, signal, untracked } from '@angular/core'
import { useDismissible } from './useWizardUi'
import { TOUR_START_EVENT } from './tourEvents'
import { useLocation } from './useRouter'
import { IS_BROWSER } from '../utils/browser'

/**
 * Aviso de cookies: se queda en todas las páginas hasta que la persona toque «Aceptar».
 * Durante un recorrido guiado se aparta para no tapar los pasos, pero eso no cuenta como aceptado:
 * vuelve en la siguiente página.
 */
export function useCookieNotice() {
  const { visible, dismiss } = useDismissible('bva:aviso-cookies')
  const { pathname } = useLocation()
  const aside = signal(false)
  const stepAside = () => aside.set(true)

  effect(() => {
    pathname()
    untracked(() => aside.set(false))
  })

  if (IS_BROWSER) {
    window.addEventListener(TOUR_START_EVENT, stepAside)
    inject(DestroyRef).onDestroy(() => window.removeEventListener(TOUR_START_EVENT, stepAside))
  }

  return { visible: () => visible() && !aside(), dismiss }
}
