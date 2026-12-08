import { DOCUMENT } from '@angular/common'
import { effect, inject } from '@angular/core'
import { inlineJson } from '../utils/seo'

/** Publica datos estructurados (schema.org) en el <head> mientras el componente está en pantalla. */
export function useJsonLd(id: string, data: () => unknown) {
  const document = inject(DOCUMENT)
  effect((onCleanup) => {
    document.getElementById(id)?.remove() // el que dejó el prerender, para no duplicarlo
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.id = id
    script.textContent = inlineJson(data())
    document.head.appendChild(script)
    onCleanup(() => script.remove())
  })
}
