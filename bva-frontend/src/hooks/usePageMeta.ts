import { DOCUMENT } from '@angular/common'
import { effect, inject } from '@angular/core'
import { SITE } from '../config/site'
import { DEFAULT_DESCRIPTION, OG_IMAGE_PATH, absoluteUrl, fullTitle, pageUrl } from '../utils/seo'
import { useLocation } from './useRouter'
import { IS_BROWSER } from '../utils/browser'

/** Crea o actualiza una etiqueta <meta>/<link> del <head> (las de index.html se reutilizan). */
function setHeadTag(document: Document, selector: string, create: () => HTMLElement, attr: string, value: string) {
  let el = document.head.querySelector<HTMLElement>(selector)
  if (!el) {
    el = create()
    document.head.appendChild(el)
  }
  el.setAttribute(attr, value)
}

const meta = (document: Document, key: string, value: string, attr: 'name' | 'property' = 'name') =>
  setHeadTag(
    document,
    `meta[${attr}="${key}"]`,
    () => {
      const m = document.createElement('meta')
      m.setAttribute(attr, key)
      return m
    },
    'content',
    value,
  )

const canonical = (document: Document, href: string) =>
  setHeadTag(
    document,
    'link[rel="canonical"]',
    () => {
      const l = document.createElement('link')
      l.rel = 'canonical'
      return l
    },
    'href',
    href,
  )

type PageMeta = { title?: string; description?: string; noindex?: boolean }

/**
 * Título, descripción, URL canónica, Open Graph y Twitter por página (SPA). El build ya deja
 * estas etiquetas en el HTML de cada ruta pública; aquí se mantienen al navegar sin recargar.
 */
export function usePageMeta(source: PageMeta | (() => PageMeta) = {}) {
  const { pathname } = useLocation()
  const document = inject(DOCUMENT)
  effect(() => {
    const { title, description = DEFAULT_DESCRIPTION, noindex = false } = typeof source === 'function' ? source() : source
    const text = fullTitle(title)
    const origin = SITE.url || (IS_BROWSER ? window.location.origin : '')
    const url = pageUrl(origin, pathname())
    const image = absoluteUrl(origin, OG_IMAGE_PATH)
    document.title = text
    meta(document, 'description', description)
    meta(document, 'robots', noindex ? 'noindex, follow' : 'index, follow')
    meta(document, 'og:title', text, 'property')
    meta(document, 'og:description', description, 'property')
    meta(document, 'og:url', url, 'property')
    meta(document, 'og:image', image, 'property')
    meta(document, 'twitter:title', text)
    meta(document, 'twitter:description', description)
    meta(document, 'twitter:image', image)
    canonical(document, url)
  })
}
