/**
 * Utilidades de SEO puras: las usa el navegador (usePageMeta) y también el build
 * (build/postbuild.ts genera robots.txt, sitemap.xml y el HTML de cada ruta pública).
 */
import { SITE } from '../config/site'
import { seo } from '../content/es'

/** Imagen para compartir en redes (1200×630, JPEG, en public/). */
export const OG_IMAGE_PATH = '/og-image.jpg'

/** Descripción por defecto del sitio. */
export const DEFAULT_DESCRIPTION = seo.defaultDescription

/** Título completo de una página: «Servicios · BVA» o el de la portada (con las palabras que se buscan). */
export const fullTitle = (title?: string | null) => (title ? `${title} · ${SITE.shortName}` : seo.homeTitle)

/** Une la URL del sitio con una ruta, sin barras de más. Sin URL de sitio, deja la ruta sola. */
export const absoluteUrl = (siteUrl: string, path: string) => {
  const base = siteUrl.replace(/\/+$/, '')
  const clean = path.startsWith('/') ? path : `/${path}`
  return `${base}${clean}`
}

/** Escapa un texto para ponerlo dentro de un atributo o un nodo de HTML/XML. */
export const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/**
 * URL pública de una página, tal como la sirve el hosting: Cloudflare Pages redirige «/servicios» a
 * «/servicios/» (308). La canónica, og:url y el sitemap deben apuntar a la URL final, no a una
 * redirección, o Google recibe señales contradictorias y puede no indexar la página.
 */
export const pageUrl = (siteUrl: string, path: string) => {
  const clean = path.split(/[?#]/)[0]!.replace(/\/+$/, '')
  return absoluteUrl(siteUrl, `${clean}/`)
}

export type SitemapEntry = { path: string; priority: number }

/** sitemap.xml con las rutas públicas. Necesita la URL absoluta del sitio. */
export function buildSitemap(siteUrl: string, entries: readonly SitemapEntry[], lastmod: string): string {
  const urls = entries
    .map(
      (e) =>
        `  <url>\n    <loc>${escapeHtml(pageUrl(siteUrl, e.path))}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <priority>${e.priority.toFixed(1)}</priority>\n  </url>`,
    )
    .join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
}

/** robots.txt: todo indexable salvo las áreas privadas; con URL del sitio, apunta al sitemap. */
export function buildRobots(siteUrl: string, privatePaths: readonly string[]): string {
  const lines = ['User-agent: *', 'Allow: /', ...privatePaths.map((p) => `Disallow: ${p}`)]
  if (siteUrl) lines.push('', `Sitemap: ${absoluteUrl(siteUrl, '/sitemap.xml')}`)
  return `${lines.join('\n')}\n`
}

export type HtmlMeta = { title: string; description: string; url: string; image: string; noindex?: boolean }

/** Reemplaza el contenido de una etiqueta <meta> o <link> si existe en el HTML. */
const replaceAttr = (html: string, selector: RegExp, value: string) =>
  html.replace(selector, (_match, start: string, end: string) => `${start}${escapeHtml(value)}${end}`)

/**
 * Pone título, descripción, URL canónica e imagen de una página en el index.html generado.
 * Así WhatsApp, Facebook y los buscadores ven los datos correctos sin ejecutar JavaScript.
 */
export function applyHtmlMeta(html: string, meta: HtmlMeta): string {
  let out = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(meta.title)}</title>`)
  const pairs: [RegExp, string][] = [
    [/(<meta\s+name="description"\s+content=")[^"]*(")/, meta.description],
    [/(<meta\s+property="og:title"\s+content=")[^"]*(")/, meta.title],
    [/(<meta\s+property="og:description"\s+content=")[^"]*(")/, meta.description],
    [/(<meta\s+property="og:url"\s+content=")[^"]*(")/, meta.url],
    [/(<meta\s+property="og:image"\s+content=")[^"]*(")/, meta.image],
    [/(<meta\s+name="twitter:title"\s+content=")[^"]*(")/, meta.title],
    [/(<meta\s+name="twitter:description"\s+content=")[^"]*(")/, meta.description],
    [/(<meta\s+name="twitter:image"\s+content=")[^"]*(")/, meta.image],
    [/(<link\s+rel="canonical"\s+href=")[^"]*(")/, meta.url],
    [/(<meta\s+name="robots"\s+content=")[^"]*(")/, meta.noindex ? 'noindex, follow' : 'index, follow'],
  ]
  for (const [selector, value] of pairs) out = replaceAttr(out, selector, value)
  return out
}

export type FaqItem = { q: string; a: string }

/** Datos estructurados FAQPage (schema.org) a partir de preguntas y respuestas. */
export const faqJsonLd = (items: readonly FaqItem[]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: items.map((item) => ({
    '@type': 'Question',
    name: item.q,
    acceptedAnswer: { '@type': 'Answer', text: item.a },
  })),
})

export type BusinessInfo = {
  url: string
  email: string
  /** Solo dígitos con código de país; vacío = sin teléfono. */
  phone: string
  /** Datos legales reales; vacíos o entre corchetes no se publican. */
  legalName: string
  taxId: string
  address: string
}

const real = (value: string) => (value && !/\[[^\]]*\]/.test(value) ? value : undefined)

/** Datos estructurados Organization + LocalBusiness (schema.org) para index.html. */
export function organizationJsonLd(info: BusinessInfo) {
  const image = info.url ? absoluteUrl(info.url, OG_IMAGE_PATH) : OG_IMAGE_PATH
  const data = {
    '@context': 'https://schema.org',
    '@type': ['Organization', 'LocalBusiness'],
    name: SITE.name,
    legalName: real(info.legalName),
    taxID: real(info.taxId),
    description: DEFAULT_DESCRIPTION,
    url: info.url || undefined,
    logo: info.url ? absoluteUrl(info.url, '/favicon.svg') : undefined,
    image,
    email: info.email,
    telephone: info.phone ? `+${info.phone}` : undefined,
    areaServed: { '@type': 'Country', name: SITE.country },
    address: {
      '@type': 'PostalAddress',
      streetAddress: real(info.address),
      addressCountry: 'CR',
    },
    priceRange: '₡₡',
  }
  return JSON.parse(JSON.stringify(data)) as Record<string, unknown>
}

/** Datos estructurados WebSite: ayudan a Google a mostrar «BVA Business Solutions» como nombre del sitio. */
export const websiteJsonLd = (url: string) =>
  JSON.parse(
    JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE.name,
      alternateName: SITE.shortName,
      url: url ? pageUrl(url, '/') : undefined,
      inLanguage: 'es-CR',
    }),
  ) as Record<string, unknown>

/** JSON seguro para incrustar en una etiqueta <script> (no puede cerrar la etiqueta). */
export const inlineJson = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c')
