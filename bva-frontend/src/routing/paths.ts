// Única fuente de verdad para las URLs del sitio. Cambia una ruta aquí y no en cada <Link>.
export const PATHS = Object.freeze({
  home: '/',
  services: '/servicios',
  blankPreview: '/servicios/pagina-blanca',
  modularPlan: '/servicios/pagina-modular',
  customIdea: '/servicios/a-la-medida',
  gallery: '/servicios/ejemplos',
  agents: '/servicios/agentes',
  platform: '/plataforma',
  contact: '/contacto',
  login: '/ingresar',
  register: '/registro',
  forgotPassword: '/recuperar',
  resetPassword: '/restablecer',
  admin: '/admin',
  /** Dirección anterior del panel de la empresa: redirige a /panel. */
  client: '/mi-negocio',
  panel: '/panel',
  tenantSite: '/sitio/:slug',
  privacy: '/privacidad',
  terms: '/terminos',
  cookies: '/cookies',
  tracking: '/seguimiento',
})

/** Rutas que exigen sesión: no muestran el pie de página público. */
export const PRIVATE_PATHS: readonly string[] = [PATHS.admin, PATHS.panel, PATHS.client]

/** true si la ruta es una zona con sesión (la propia o una subruta). */
export const isPrivatePath = (pathname: string) =>
  PRIVATE_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))

/** Anclas de las secciones de la portada (/#proceso, /#negocios…). */
export const HOME_ANCHORS = Object.freeze({
  services: 'servicios',
  process: 'proceso',
  platform: 'plataforma',
  industries: 'negocios',
  contact: 'contacto',
})

/** Ruta a una sección de la portada: toAnchor('proceso') -> "/#proceso" */
export const toAnchor = (anchor: string) => `${PATHS.home}#${anchor}`

/**
 * Secciones del panel de BVA con su dirección: /admin/empresas, /admin/empresas/7, /admin/pagos…
 * El id es el de la pestaña (content/es.ts adminLive.tabs); el valor, la parte de la URL.
 */
export const ADMIN_SECTIONS = Object.freeze({
  overview: '',
  tenants: 'empresas',
  requests: 'solicitudes',
  mail: 'correos',
  notes: 'seguimiento',
  deletions: 'bajas',
  subscriptions: 'suscripciones',
  payments: 'pagos',
  income: 'ingresos',
  finance: 'finanzas',
  invoices: 'facturas',
  agentSales: 'venta-de-agentes',
  agentRuns: 'bitacora-de-agentes',
  clients: 'agente-16',
  campaigns: 'promociones',
  security: 'seguridad',
  audit: 'bitacora',
  consents: 'consentimientos',
  legal: 'textos-legales',
  team: 'equipo',
  system: 'sistema',
  settings: 'configuracion',
  decor: 'decoracion',
  support: 'soporte',
} as const)
export type AdminSection = keyof typeof ADMIN_SECTIONS

/** adminUrl('tenants', 7) -> "/admin/empresas/7"; adminUrl('payments', undefined, 'pending') -> "/admin/pagos?filtro=pending" */
export function adminUrl(section: string, id?: string | number, filter?: string): string {
  const slug = (ADMIN_SECTIONS as Record<string, string>)[section] ?? ''
  const path = [PATHS.admin, slug, id === undefined ? '' : encodeURIComponent(String(id))].filter(Boolean).join('/')
  return filter ? `${path}?filtro=${encodeURIComponent(filter)}` : path
}

/**
 * Pestañas de la ficha de una empresa con su parte de la URL: /admin/empresas/7?pestana=cobros.
 * La primera (resumen) no lleva parámetro.
 */
export const COMPANY_TABS = Object.freeze({
  summary: 'resumen',
  general: 'datos',
  site: 'pagina',
  billing: 'cobros',
  agents: 'agentes',
  users: 'usuarios',
  notes: 'notas',
} as const)
export type CompanyTab = keyof typeof COMPANY_TABS

/** companyUrl(7, 'billing') -> "/admin/empresas/7?pestana=cobros" */
export const companyUrl = (id: string | number, tab: CompanyTab = 'summary') =>
  tab === 'summary' ? adminUrl('tenants', id) : `${adminUrl('tenants', id)}?pestana=${COMPANY_TABS[tab]}`

/** "/admin/empresas/7" -> { section: 'tenants', id: '7' }. Una sección desconocida es el resumen. */
export function parseAdminPath(pathname: string): { section: AdminSection; id?: string } {
  const [slug = '', id] = pathname.slice(PATHS.admin.length).split('/').filter(Boolean)
  const entry = (Object.entries(ADMIN_SECTIONS) as [AdminSection, string][]).find(([, value]) => value === slug)
  return { section: entry?.[0] ?? 'overview', id: entry && id ? decodeURIComponent(id) : undefined }
}

/** Página pública de una empresa cliente: tenantSiteUrl('selva-verde') -> "/sitio/selva-verde" */
export const tenantSiteUrl = (slug: string) => PATHS.tenantSite.replace(':slug', encodeURIComponent(slug))
