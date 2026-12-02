import { useEffect } from 'react'
import { inlineJson } from '../utils/seo'

/** Publica datos estructurados (schema.org) en el <head> mientras el componente está en pantalla. */
export function useJsonLd(id: string, data: unknown) {
  const json = inlineJson(data)
  useEffect(() => {
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.id = id
    script.textContent = json
    document.head.appendChild(script)
    return () => script.remove()
  }, [id, json])
}
