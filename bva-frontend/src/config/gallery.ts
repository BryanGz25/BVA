import type { SiteLayout } from '../utils/siteModel'

/**
 * Ejemplos de la galería. Cada uno es una página real dibujada con el mismo motor de la vista
 * previa: rubro (plantilla), diseño y, en modulares, los módulos activos. Para agregar un ejemplo
 * basta con sumar una fila aquí (los textos salen de la plantilla del rubro en content/es.ts).
 */
export type GalleryExample = {
  id: string
  kind: 'blanca' | 'modular'
  /** Plantilla del rubro (blankPreview.templates). */
  template: string
  layout: SiteLayout
  /** Página blanca: plan que define sus secciones. */
  plan?: 'basica' | 'negocio' | 'premium'
  /** Página modular: rubro del plan (modularPlan.businesses) y módulos activos. */
  business?: string
  modules?: readonly string[]
}

export const GALLERY_EXAMPLES: readonly GalleryExample[] = Object.freeze([
  { id: 'cafe-clasico', kind: 'blanca', template: 'cafeteria', layout: 'clasico', plan: 'negocio' },
  { id: 'belleza-moderno', kind: 'blanca', template: 'belleza', layout: 'moderno', plan: 'premium' },
  { id: 'profesional-editorial', kind: 'blanca', template: 'profesional', layout: 'editorial', plan: 'negocio' },
  { id: 'salud-basica', kind: 'blanca', template: 'salud', layout: 'moderno', plan: 'basica' },
  { id: 'taller-clasico', kind: 'blanca', template: 'taller', layout: 'clasico', plan: 'premium' },
  { id: 'turismo-editorial', kind: 'blanca', template: 'turismo', layout: 'editorial', plan: 'negocio' },
  {
    id: 'restaurante-pedidos',
    kind: 'modular',
    template: 'cafeteria',
    layout: 'moderno',
    business: 'restaurante',
    modules: ['commerce', 'campaigns', 'ai_agents'],
  },
  {
    id: 'salon-citas',
    kind: 'modular',
    template: 'belleza',
    layout: 'editorial',
    business: 'belleza',
    modules: ['crm', 'appointments', 'campaigns'],
  },
  {
    id: 'turismo-reservas',
    kind: 'modular',
    template: 'turismo',
    layout: 'clasico',
    business: 'turismo',
    modules: ['crm', 'tourism', 'campaigns', 'ai_agents'],
  },
  {
    id: 'taller-agenda',
    kind: 'modular',
    template: 'taller',
    layout: 'moderno',
    business: 'taller',
    modules: ['crm', 'appointments'],
  },
  {
    id: 'profesional-consultas',
    kind: 'modular',
    template: 'profesional',
    layout: 'clasico',
    business: 'profesional',
    modules: ['crm', 'appointments', 'ai_agents'],
  },
  {
    id: 'clinica-pacientes',
    kind: 'modular',
    template: 'salud',
    layout: 'editorial',
    business: 'profesional',
    modules: ['crm', 'appointments', 'campaigns'],
  },
])
