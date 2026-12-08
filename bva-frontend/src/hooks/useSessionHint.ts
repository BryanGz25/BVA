import { DestroyRef, effect, inject, signal, untracked } from '@angular/core'
import { SESSION_CHANGE_EVENT, readSession, type SessionKind } from '../utils/sessionStore'
import { useLocation } from './useRouter'
import { IS_BROWSER } from '../utils/browser'

/** Si parece haber una sesión abierta en este navegador (para mostrar «Ir al panel»). */
export function useSessionHint() {
  const { pathname } = useLocation()
  const kind = signal<SessionKind | null>(readSession())
  const refresh = () => kind.set(readSession())

  if (IS_BROWSER) {
    window.addEventListener(SESSION_CHANGE_EVENT, refresh)
    window.addEventListener('storage', refresh)
    window.addEventListener('focus', refresh)
    inject(DestroyRef).onDestroy(() => {
      window.removeEventListener(SESSION_CHANGE_EVENT, refresh)
      window.removeEventListener('storage', refresh)
      window.removeEventListener('focus', refresh)
    })
  }
  effect(() => {
    pathname()
    untracked(refresh)
  })
  return kind.asReadonly()
}
