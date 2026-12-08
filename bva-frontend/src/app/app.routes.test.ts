import { beforeEach, describe, expect, it } from 'vitest'
import { routes } from './app.routes'
import { PATHS } from '../routing/paths'
import { findByRole, renderRoutes, screen } from '../test/render'

const CASES: [string, RegExp][] = [
  [PATHS.home, /Su negocio/],
  [PATHS.services, /Servicios que trabajan por usted/],
  [PATHS.blankPreview, /Arme su página en dos minutos/],
  [PATHS.modularPlan, /Pague solo por lo que usa/],
  [PATHS.platform, /Su negocio en una sola pantalla/],
  [PATHS.contact, /Qué tarea quiere dejar de hacer/],
  [PATHS.login, /Bienvenido de vuelta/],
  [PATHS.privacy, /Política de privacidad/],
  [PATHS.register, /Encienda el panel de su empresa/],
  [PATHS.forgotPassword, /Recuperar su contraseña/],
  [PATHS.resetPassword, /Elegir una contraseña nueva/],
  ['/ruta-que-no-existe', /Esta página no existe/],
]

// Cada ruta descarga su página bajo demanda: en una máquina de CI en frío puede tardar varios segundos.
describe('rutas del sitio', () => {
  beforeEach(() => window.localStorage.clear())

  it.each(CASES)('%s muestra su título principal', async (path, title) => {
    await renderRoutes(routes, path)
    expect(await findByRole('heading', { level: 1, name: title }, 20_000)).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
  }, 30_000)

  it('el encabezado y el pie aparecen en todas las páginas', async () => {
    await renderRoutes(routes, PATHS.services)
    await findByRole('heading', { level: 1 }, 20_000)
    expect(screen.getByRole('navigation', { name: 'Principal' })).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  }, 30_000)
})
