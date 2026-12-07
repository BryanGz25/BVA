import { useEffect, useState } from 'react'
import { fetchPublishedLegal, type LegalKey, type PublishedLegal } from '../services/legalService'

/**
 * La versión publicada de un documento legal. Mientras carga, o si nunca se publicó o no hay API,
 * es null y la página muestra el texto fijo del sitio.
 */
export function usePublishedLegal(key: LegalKey): PublishedLegal | null {
  const [doc, setDoc] = useState<PublishedLegal | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    fetchPublishedLegal(key, controller.signal)
      .then((value) => !controller.signal.aborted && setDoc(value))
      .catch(() => {})
    return () => controller.abort()
  }, [key])
  return doc
}
