/**
 * Galería de ejemplos: el sitio de cada ejemplo, los filtros y a dónde lleva «Usar este ejemplo».
 * Funciones puras para poder probarlas.
 */
import { GALLERY_EXAMPLES, type GalleryExample } from '../config/gallery'
import { PATHS } from '../routing/paths'
import { blankPreview } from '../content/es'
import { draftFromTemplate } from './blankPreview'
import { extrasFor, type SiteModel } from './siteModel'

export type KindFilter = 'todos' | GalleryExample['kind']
export type GalleryFilters = { kind: KindFilter; template: string }
export const ALL = 'todos'

/** Página completa del ejemplo, lista para PreviewSite. */
export function exampleSite(example: GalleryExample): SiteModel {
  const draft = { ...draftFromTemplate(example.template), layout: example.layout, plan: example.plan ?? 'negocio' }
  return {
    draft,
    kind: example.kind,
    modules: example.modules ?? [],
    layout: example.layout,
    extras: extrasFor(example.template),
  }
}

/** Ejemplos que cumplen los filtros. */
export function filterExamples(filters: GalleryFilters, list: readonly GalleryExample[] = GALLERY_EXAMPLES): GalleryExample[] {
  return list.filter(
    (e) => (filters.kind === ALL || e.kind === filters.kind) && (filters.template === ALL || e.template === filters.template),
  )
}

/** Rubros que aparecen en la galería, con su nombre visible y en el orden de las plantillas. */
export function galleryTemplates(list: readonly GalleryExample[] = GALLERY_EXAMPLES): { id: string; label: string }[] {
  const used = new Set(list.map((e) => e.template))
  return blankPreview.templates.filter((t) => used.has(t.id)).map((t) => ({ id: t.id, label: t.label }))
}

/** Asistente y estado de navegación para empezar desde un ejemplo. */
export function exampleTarget(example: GalleryExample): { to: string; state: Record<string, unknown> } {
  if (example.kind === 'blanca') return { to: PATHS.blankPreview, state: { template: example.template, plan: example.plan } }
  return { to: PATHS.modularPlan, state: { preset: { business: example.business ?? 'otro', active: example.modules ?? [] } } }
}
