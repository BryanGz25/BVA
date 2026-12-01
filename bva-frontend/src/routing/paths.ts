// Única fuente de verdad para las URLs del sitio. Cambia una ruta aquí y no en cada <Link>.
export const PATHS = Object.freeze({
  home: '/',
  services: '/servicios',
  blankPreview: '/servicios/pagina-blanca',
  modularPlan: '/servicios/pagina-modular',
  platform: '/plataforma',
  contact: '/contacto',
  login: '/ingresar',
  admin: '/admin',
  client: '/mi-negocio',
  privacy: '/privacidad',
})

/** Rutas que exigen sesión: no muestran el pie de página público. */
export const PRIVATE_PATHS: readonly string[] = [PATHS.admin, PATHS.client]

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
