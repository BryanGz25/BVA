/**
 * Datos fijos de la vista previa de la página blanca: fotos de portada y tipos de letra.
 * Los textos visibles de cada opción están en content/es.ts (blankPreview.covers y .fonts).
 */

/** Fotos de portada (los pósteres de los videos del sitio). `null` = degradado con el color. */
export const PREVIEW_COVERS: Readonly<Record<string, string | null>> = Object.freeze({
  // «rubro» se resuelve con la ilustración del tipo de negocio (ver rubroImages).
  rubro: null,
  local: '/video/services.jpg',
  equipo: '/video/hero.jpg',
  acuerdo: '/video/contact.jpg',
  digital: '/video/cta.jpg',
  color: null,
})

/** Rubros con ilustraciones propias en public/img/rubros/<rubro>/ (portada y dos detalles). */
const ILLUSTRATED = ['cafeteria', 'belleza', 'taller', 'profesional', 'salud', 'turismo'] as const

/**
 * Ilustraciones del rubro: portada y fotos de galería distintas para cada tipo de negocio.
 * Un rubro sin ilustraciones devuelve null y la página usa las fotos generales.
 */
export function rubroImages(template: string): { cover: string; gallery: string[] } | null {
  if (!(ILLUSTRATED as readonly string[]).includes(template)) return null
  const base = `/img/rubros/${template}`
  return { cover: `${base}/portada.svg`, gallery: [`${base}/portada.svg`, `${base}/detalle-1.svg`, `${base}/detalle-2.svg`] }
}

/** Familias de letra para los títulos de la página de ejemplo (sin descargar fuentes nuevas). */
export const PREVIEW_FONTS: Readonly<Record<string, string>> = Object.freeze({
  moderna: "'Sora', 'Inter', system-ui, sans-serif",
  clasica: "Georgia, 'Times New Roman', serif",
  amigable: "'Trebuchet MS', 'Segoe UI', system-ui, sans-serif",
})

/** Límites de la vista previa. */
export const PREVIEW_LIMITS = Object.freeze({
  maxItems: 6,
  maxLogoBytes: 2 * 1024 * 1024,
  nameLength: 40,
  headlineLength: 70,
  leadLength: 180,
  ctaLength: 24,
  itemLength: 40,
  priceLength: 20,
  contactLength: 70,
})

/** Clave de localStorage donde se guarda el avance (sin el logo, que es local y temporal). */
export const PREVIEW_STORAGE_KEY = 'bva:pagina-blanca:v1'
