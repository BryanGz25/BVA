import { PATHS } from '../routing/paths'
import { pages } from '../content/es'

/**
 * Qué se muestra en cada ruta y cómo la ven los buscadores. Lo leen el diseño público
 * (fondo 3D, botón de WhatsApp) y el build (sitemap.xml, robots.txt y HTML por ruta).
 */

export type PublicPage = {
  path: string
  title: string | null
  description: string
  /** Prioridad en sitemap.xml (0 a 1). */
  priority: number
}

/** Páginas públicas que se indexan: van al sitemap y se prerenderizan sus etiquetas. */
export const PUBLIC_PAGES: readonly PublicPage[] = Object.freeze([
  { path: PATHS.home, title: pages.home.title, description: pages.home.description, priority: 1 },
  { path: PATHS.services, title: pages.services.title, description: pages.services.description, priority: 0.9 },
  { path: PATHS.blankPreview, title: pages.blankPreview.title, description: pages.blankPreview.description, priority: 0.8 },
  { path: PATHS.modularPlan, title: pages.modularPlan.title, description: pages.modularPlan.description, priority: 0.8 },
  { path: PATHS.customIdea, title: pages.customIdea.title, description: pages.customIdea.description, priority: 0.7 },
  { path: PATHS.gallery, title: pages.gallery.title, description: pages.gallery.description, priority: 0.8 },
  { path: PATHS.agents, title: pages.agents.title, description: pages.agents.description, priority: 0.8 },
  { path: PATHS.agentDemo, title: pages.agentLiveDemo.title, description: pages.agentLiveDemo.description, priority: 0.7 },
  { path: PATHS.platform, title: pages.platform.title, description: pages.platform.description, priority: 0.6 },
  { path: PATHS.contact, title: pages.contact.title, description: pages.contact.description, priority: 0.8 },
  { path: PATHS.terms, title: pages.terms.title, description: pages.terms.description, priority: 0.3 },
  { path: PATHS.privacy, title: pages.privacy.title, description: pages.privacy.description, priority: 0.3 },
  { path: PATHS.cookies, title: pages.cookies.title, description: pages.cookies.description, priority: 0.2 },
])

/** Áreas privadas o de consulta: no se indexan (robots.txt y noindex). */
export const PRIVATE_PATHS: readonly string[] = Object.freeze([
  PATHS.panel,
  PATHS.admin,
  PATHS.login,
  PATHS.tracking,
  PATHS.forgotPassword,
  PATHS.resetPassword,
])

/** Páginas de consulta o privadas: sin fondo 3D (Three.js no se descarga en ellas). */
const NO_SCENE: readonly string[] = [...PRIVATE_PATHS, PATHS.register, PATHS.privacy, PATHS.terms, PATHS.cookies]

/** Donde el botón flotante de WhatsApp estorba o ya están los datos de contacto. */
const NO_WHATSAPP: readonly string[] = [
  PATHS.contact,
  PATHS.blankPreview,
  PATHS.modularPlan,
  PATHS.login,
  PATHS.register,
  PATHS.forgotPassword,
  PATHS.resetPassword,
  PATHS.admin,
  PATHS.panel,
]

/** Sin barra final; toda subruta del panel de BVA (/admin/empresas) cuenta como /admin. */
export const normalize = (pathname: string) => {
  const clean = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  return clean.startsWith(`${PATHS.admin}/`) ? PATHS.admin : clean
}

/** Solo las páginas de marketing llevan el fondo 3D. */
export const showsScene = (pathname: string) => !NO_SCENE.includes(normalize(pathname))

/** El botón flotante de WhatsApp no aparece en el contacto, los asistentes ni las áreas privadas. */
export const showsWhatsappButton = (pathname: string) => !NO_WHATSAPP.includes(normalize(pathname))
