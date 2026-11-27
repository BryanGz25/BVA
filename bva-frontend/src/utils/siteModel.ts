/**
 * Página pública de un cliente: qué secciones lleva y con qué contenido.
 * - Página blanca: las secciones dependen del plan (Básica, Negocio o Premium).
 * - Página modular: cada módulo activo agrega su sección (citas, hospedaje, tienda, promoción,
 *   formulario de contacto y chat con el agente de IA).
 * Funciones puras: la usan la vista previa del asistente y el panel de administración.
 */
import { clientSite, type SiteExtras } from '../content/es'
import { PREVIEW_COVERS } from '../config/blankPreview'
import type { Draft } from './blankPreview'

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

/** Secciones de la página blanca según su plan (el encabezado y el pie van siempre). */
const BLANK_SECTIONS: Readonly<Record<string, readonly SectionId[]>> = Object.freeze({
  basica: ['hero', 'items', 'contact'],
  negocio: ['hero', 'about', 'items', 'testimonials', 'contact'],
  premium: ['hero', 'about', 'items', 'gallery', 'testimonials', 'faq', 'news', 'contact'],
})

const has = (m: SiteModel, key: string) => m.modules.includes(key)

/** Secciones de la página, en orden. */
export function sectionsFor(m: SiteModel): SectionId[] {
  if (m.kind === 'blanca') return [...(BLANK_SECTIONS[m.draft.plan] ?? BLANK_SECTIONS.negocio)]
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

/** Contenido extra del rubro; las habitaciones salen del rubro de turismo si el propio no tiene. */
export function extrasFor(template: string): SiteExtras {
  const own = EXTRAS[template] ?? EXTRAS.cafeteria
  return own.rooms.length ? own : { ...own, rooms: EXTRAS.turismo.rooms }
}

/** Fotos de la galería: las de portada que hay, en orden, para cada leyenda. */
export const galleryImages = (count: number): (string | null)[] => {
  const photos = Object.values(PREVIEW_COVERS).filter((src): src is string => Boolean(src))
  return Array.from({ length: count }, (_, i) => photos[i % photos.length] ?? null)
}

/** Página blanca a partir del borrador del asistente. */
export const siteFromDraft = (draft: Draft): SiteModel => ({
  draft,
  kind: 'blanca',
  modules: [],
  layout: isSiteLayout(draft.layout) ? draft.layout : 'clasico',
  extras: extrasFor(draft.template),
})
