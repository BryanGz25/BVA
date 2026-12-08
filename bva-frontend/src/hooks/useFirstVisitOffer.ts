import { effect, signal, untracked } from '@angular/core'
import { readFlag, useDismissible } from './useWizardUi'
import { writeStorage } from '../utils/storage'

/** Marca de «ya se le ofreció el recorrido», común a todo el sitio (ver config/legal.ts). */
export const FIRST_VISIT_KEY = 'bva:primera-vez'

/**
 * Invitación «¿Primera vez aquí?»: aparece solo en la primera página con asistente que se visite.
 * Queda a la vista mientras la persona esté en ella; en las demás ya no se ofrece.
 * `storageKey` recuerda además que ese recorrido en particular ya se cerró.
 */
export function useFirstVisitOffer(storageKey: string) {
  const own = useDismissible(storageKey)
  const offeredBefore = signal(readFlag(FIRST_VISIT_KEY)).asReadonly()
  const visible = () => own.visible() && !offeredBefore()

  // Sin almacenamiento, se ofrece de nuevo en la próxima visita.
  effect(() => {
    if (visible()) untracked(() => writeStorage(FIRST_VISIT_KEY, '1'))
  })

  return { visible, dismiss: own.dismiss }
}
