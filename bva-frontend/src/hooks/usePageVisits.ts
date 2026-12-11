import { effect, untracked } from '@angular/core'
import { useLocation } from './useRouter'
import { isPrivatePath } from '../routing/paths'
import { recordVisit } from '../services/visitService'
import { IS_BROWSER } from '../utils/browser'

/**
 * Cuenta cada página pública que se abre (las zonas con sesión no). Solo en el navegador: al
 * prerenderizar no hay visita. En las pruebas (jsdom) no hace nada.
 */
export function usePageVisits() {
  const location = useLocation()
  const testing = IS_BROWSER && navigator.userAgent.includes('jsdom')
  effect(() => {
    const path = location.pathname()
    location.key()
    if (!IS_BROWSER || testing || isPrivatePath(path)) return
    untracked(() => void recordVisit(path))
  })
}
