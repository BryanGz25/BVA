import { RenderMode, type ServerRoute } from '@angular/ssr'
import { PUBLIC_PAGES } from '../config/routes'
import { PATHS } from '../routing/paths'

const seg = (path: string) => path.replace(/^\//, '')

/**
 * Las páginas públicas se renderizan en HTML al compilar (prerender): llegan completas a los buscadores
 * y a la persona, y luego se hidratan por partes. Las áreas con sesión (panel, admin, ingreso) y el sitio
 * de cada empresa se dibujan en el navegador, porque dependen de quién entra.
 */
export const serverRoutes: ServerRoute[] = [
  ...PUBLIC_PAGES.map((page) => ({ path: seg(page.path), renderMode: RenderMode.Prerender as const })),
  { path: seg(PATHS.register), renderMode: RenderMode.Prerender },
  { path: '**', renderMode: RenderMode.Client },
]
