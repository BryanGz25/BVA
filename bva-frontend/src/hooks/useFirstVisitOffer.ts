import { useEffect, useState } from 'react'
import { readFlag, useDismissible } from './useWizardUi'

/** Marca de «ya se le ofreció el recorrido», común a todo el sitio (ver config/legal.ts). */
export const FIRST_VISIT_KEY = 'bva:primera-vez'

/**
 * Invitación «¿Primera vez aquí?»: aparece solo en la primera página con asistente que se visite.
 * Queda a la vista mientras la persona esté en ella; en las demás ya no se ofrece.
 * `storageKey` recuerda además que ese recorrido en particular ya se cerró.
 */
export function useFirstVisitOffer(storageKey: string) {
  const own = useDismissible(storageKey)
  const [offeredBefore] = useState(() => readFlag(FIRST_VISIT_KEY))
  const visible = own.visible && !offeredBefore

  useEffect(() => {
    if (!visible) return
    try {
      window.localStorage.setItem(FIRST_VISIT_KEY, '1')
    } catch {
      // Sin almacenamiento: se ofrece de nuevo en la próxima visita.
    }
  }, [visible])

  return { visible, dismiss: own.dismiss }
}
