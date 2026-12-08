import { effect, signal } from '@angular/core'
import { fetchPublishedLegal, type LegalKey, type PublishedLegal } from '../services/legalService'
import { IS_BROWSER } from '../utils/browser'

/**
 * La versión publicada de un documento legal. Mientras carga, o si nunca se publicó o no hay API,
 * es null y la página muestra el texto fijo del sitio.
 */
export function usePublishedLegal(key: LegalKey) {
  const doc = signal<PublishedLegal | null>(null)
  effect((onCleanup) => {
    // La versión publicada se pide en el navegador: el prerender deja el texto fijo, igual al inicial.
    if (!IS_BROWSER) return
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    fetchPublishedLegal(key, controller.signal)
      .then((value) => !controller.signal.aborted && doc.set(value))
      .catch(() => {})
  })
  return doc.asReadonly()
}
