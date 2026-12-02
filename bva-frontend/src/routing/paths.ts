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

/** Página pública de una empresa cliente: tenantSiteUrl('selva-verde') -> "/sitio/selva-verde" */
export const tenantSiteUrl = (slug: string) => PATHS.tenantSite.replace(':slug', encodeURIComponent(slug))
