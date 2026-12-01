import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { SITE } from '../config/site'
import { DEFAULT_DESCRIPTION, OG_IMAGE_PATH, absoluteUrl, fullTitle } from '../utils/seo'

/** Crea o actualiza una etiqueta <meta>/<link> del <head> (las de index.html se reutilizan). */
function setHeadTag(selector: string, create: () => HTMLElement, attr: string, value: string) {
  let el = document.head.querySelector<HTMLElement>(selector)
  if (!el) {
    el = create()
    document.head.appendChild(el)
  }
  el.setAttribute(attr, value)
}

const meta = (key: string, value: string, attr: 'name' | 'property' = 'name') =>
  setHeadTag(
    `meta[${attr}="${key}"]`,
    () => {
      const m = document.createElement('meta')
      m.setAttribute(attr, key)
      return m
    },
    'content',
    value,
  )

const canonical = (href: string) =>
  setHeadTag(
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
export function usePageMeta({ title, description = DEFAULT_DESCRIPTION, noindex = false }: PageMeta = {}) {
  const { pathname } = useLocation()

  useEffect(() => {
    const text = fullTitle(title)
    const origin = SITE.url || window.location.origin
    const url = absoluteUrl(origin, pathname)
    const image = absoluteUrl(origin, OG_IMAGE_PATH)
    document.title = text
    meta('description', description)
    meta('robots', noindex ? 'noindex, follow' : 'index, follow')
    meta('og:title', text, 'property')
    meta('og:description', description, 'property')
    meta('og:url', url, 'property')
    meta('og:image', image, 'property')
    meta('twitter:title', text)
    meta('twitter:description', description)
    meta('twitter:image', image)
    canonical(url)
  }, [title, description, noindex, pathname])
}
