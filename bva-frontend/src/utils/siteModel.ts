/**
 * Página pública de un cliente: qué secciones lleva y con qué contenido.
 * - Página blanca: las secciones dependen del plan (Básica, Negocio o Premium).
 * - Página modular: cada módulo activo agrega su sección (citas, hospedaje, tienda, promoción,
 *   formulario de contacto y chat con el agente de IA).
 * Funciones puras: la usan la vista previa del asistente y el panel de administración.
 */
import { clientSite, type SiteExtras } from '../content/es'
import { PREVIEW_COVERS, rubroImages } from '../config/blankPreview'
import { mergeExtras, normalizeBlocks, visibleBlocks } from './blocks'
import { draftFromTemplate, type Draft } from './blankPreview'

export type SiteLayout = 'clasico' | 'moderno' | 'editorial'
export type SectionId =
  | 'promo'
  | 'hero'
  | 'about'
  | 'items'
  | 'booking'
  | 'rooms'
  | 'shop'
  | 'testimonials'
  | 'lead'
  | 'gallery'
  | 'faq'
  | 'news'
  | 'contact'

export type SiteModel = {
  draft: Draft
  kind: 'blanca' | 'modular'
  modules: readonly string[]
  layout: SiteLayout
  extras: SiteExtras
}

const has = (m: SiteModel, key: string) => m.modules.includes(key)

/**
 * Secciones de la página, en orden. En la página blanca salen de sus bloques: los que la persona
 * dejó encendidos y que su plan incluye (ver config/blocks.ts). El encabezado y el pie van siempre.
 */
export function sectionsFor(m: SiteModel): SectionId[] {
  if (m.kind === 'blanca') return visibleBlocks(normalizeBlocks(m.draft.blocks), m.draft.plan)
  const list: SectionId[] = []
  if (has(m, 'campaigns')) list.push('promo')
  list.push('hero', 'about')
  if (has(m, 'appointments')) list.push('booking')
  if (has(m, 'tourism')) list.push('rooms')
  list.push(has(m, 'commerce') ? 'shop' : 'items')
  list.push('testimonials')
  if (has(m, 'crm')) list.push('lead')
  list.push('gallery', 'faq', 'contact')
  return list
}

/** Qué módulo agrega cada sección en las páginas modulares (para mostrarlo en el panel). */
export const SECTION_MODULE: Readonly<Partial<Record<SectionId, string>>> = Object.freeze({
  promo: 'campaigns',
  booking: 'appointments',
  rooms: 'tourism',
  shop: 'commerce',
  lead: 'crm',
})

/** El chat del agente de IA solo aparece en páginas modulares con ese módulo. */
export const hasChat = (m: SiteModel) => m.kind === 'modular' && has(m, 'ai_agents')

/** Enlaces del menú: las secciones con nombre propio, como máximo cinco. */
export function navFor(sections: readonly SectionId[]): { id: SectionId; label: string }[] {
  const labels = clientSite.nav as Readonly<Record<string, string>>
  return sections
    .filter((id) => labels[id])
    .slice(0, 5)
    .map((id) => ({ id, label: labels[id] }))
}

export const isSiteLayout = (id: unknown): id is SiteLayout =>
  id === 'clasico' || id === 'moderno' || id === 'editorial'

const EXTRAS = clientSite.extras as Readonly<Record<string, SiteExtras>>

const EXAMPLE_TESTIMONIALS: ReadonlySet<string> = new Set(
  Object.values(EXTRAS).flatMap((extras) => extras.testimonials.map((t) => t.text)),
)

/** La opinión es una de las inventadas de las plantillas (no la escribió el negocio). */
export const isExampleTestimonial = (text: string) => EXAMPLE_TESTIMONIALS.has(text)

/** Contenido extra del rubro; las habitaciones salen del rubro de turismo si el propio no tiene. */
export function extrasFor(template: string): SiteExtras {
  const own = EXTRAS[template] ?? EXTRAS.cafeteria
  return own.rooms.length ? own : { ...own, rooms: EXTRAS.turismo.rooms }
}

/** Fotos de la galería: las de portada que hay, en orden, para cada leyenda. */
export const galleryImages = (count: number, template = ''): (string | null)[] => {
  // Primero las ilustraciones del rubro (cada ejemplo se ve distinto); después, las fotos generales.
  const own = rubroImages(template)?.gallery ?? []
  const photos = [...own, ...Object.values(PREVIEW_COVERS).filter((src): src is string => Boolean(src))]
  return Array.from({ length: count }, (_, i) => photos[i % photos.length] ?? null)
}

/** Plantilla de contenido para cada rubro de la página modular (los que no tienen, la profesional). */
const MODULAR_TEMPLATE: Readonly<Record<string, string>> = Object.freeze({
  restaurante: 'cafeteria',
  belleza: 'belleza',
  turismo: 'turismo',
  taller: 'taller',
  tienda: 'cafeteria',
  profesional: 'profesional',
  salud: 'salud',
})

/**
 * Página pública de un plan modular mientras se arma: la marca y el color que eligió y una sección
 * por cada módulo activo. Así ve cómo queda su sitio, no solo su panel.
 */
export function siteFromPlan(plan: { business: string | null; active: readonly string[]; brandName: string; color: string }): SiteModel {
  const template = MODULAR_TEMPLATE[plan.business ?? ''] ?? 'profesional'
  const base = draftFromTemplate(template)
  // Sin nombre propio todavía, se ve el negocio de ejemplo del rubro (no el nombre del rubro).
  const draft = { ...base, name: plan.brandName.trim() || base.name, color: plan.color, layout: 'moderno' }
  return { draft, kind: 'modular', modules: plan.active, layout: 'moderno', extras: extrasFor(template) }
}

/** Plantilla de contenido según el rubro que guarda la empresa en la API. */
const INDUSTRY_TEMPLATE: Readonly<Record<string, string>> = Object.freeze({
  services: 'profesional',
  health: 'salud',
  tourism: 'turismo',
  ecommerce: 'cafeteria',
  other: 'profesional',
})

/**
 * Página real de una empresa a partir de lo que publica la API: su nombre, color, módulos y la
 * promoción vigente (si tiene el módulo). Sin módulos es una página blanca con el plan Negocio.
 */
export function siteFromPublic(data: {
  name: string
  industry: string
  primaryColor: string
  modules: readonly string[]
  promotions: readonly { title: string; description: string | null }[]
}): SiteModel {
  const template = INDUSTRY_TEMPLATE[data.industry] ?? 'profesional'
  const base = draftFromTemplate(template)
  const modular = data.modules.length > 0
  const draft = { ...base, name: data.name, color: data.primaryColor, layout: 'moderno' }
  const own = extrasFor(template)
  const promo = data.promotions[0]
  return {
    draft,
    kind: modular ? 'modular' : 'blanca',
    // Sin una promoción vigente de verdad no se muestra la franja (nunca la de ejemplo del rubro).
    modules: promo ? data.modules : data.modules.filter((m) => m !== 'campaigns'),
    layout: 'moderno',
    extras: promo ? { ...own, promo: { title: promo.title, text: promo.description ?? '' } } : own,
  }
}

/** Página blanca a partir del borrador del asistente. */
export const siteFromDraft = (draft: Draft): SiteModel => ({
  draft,
  kind: 'blanca',
  modules: [],
  layout: isSiteLayout(draft.layout) ? draft.layout : 'clasico',
  extras: mergeExtras(extrasFor(draft.template), draft.content ?? {}),
})
