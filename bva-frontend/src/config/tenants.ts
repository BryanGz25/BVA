import { ENV } from './env'
/** Marca de un cliente tal como la devuelve la API (información pública de marca). */
export type TenantTheme = {
  slug: string
  name: string
  primaryColor: string
  logoUrl: string | null
}

/**
 * Marcas de ejemplo mientras no exista el backend. Simulan la respuesta de
 * GET /api/tenants/:slug/theme. Cambia VITE_TENANT_SLUG para probar otra marca.
 */
export const MOCK_TENANTS: Readonly<Record<string, TenantTheme>> = Object.freeze({
  bva: { slug: 'bva', name: 'BVA Business Solutions', primaryColor: '#2F5BFF', logoUrl: null },
  'clinica-vida': {
    slug: 'clinica-vida',
    name: 'Clínica Vida',
    primaryColor: '#14B8A6',
    logoUrl: null,
  },
  'cabinas-arenal': {
    slug: 'cabinas-arenal',
    name: 'Cabinas Arenal',
    primaryColor: '#F97316',
    logoUrl: null,
  },
})

export const DEFAULT_TENANT_SLUG: string = ENV.vars['VITE_TENANT_SLUG'] || 'bva'
