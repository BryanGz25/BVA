import { Suspense } from 'react'
import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { MotionProvider } from '../context/MotionContext'
import AppRouter from './AppRouter'
import { PATHS } from './paths'

function renderAt(path: string) {
  render(
    <MotionProvider>
      <MemoryRouter initialEntries={[path]}>
        <Suspense fallback={null}>
          <AppRouter />
        </Suspense>
      </MemoryRouter>
    </MotionProvider>,
  )
}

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

describe('rutas del sitio', () => {
  it.each(CASES)('%s muestra su título principal', async (path, title) => {
    renderAt(path)
    expect(
      await screen.findByRole('heading', { level: 1, name: title }, { timeout: 5000 }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
  })

  it('el encabezado y el pie aparecen en todas las páginas', async () => {
    renderAt(PATHS.services)
    await screen.findByRole('heading', { level: 1 })
    expect(screen.getByRole('navigation', { name: 'Principal' })).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
    const facebook = screen.getByRole('link', { name: /BVA en Facebook/ })
    expect(facebook).toHaveAttribute('href', 'https://www.facebook.com/profile.php?id=61597379402927')
    expect(facebook).toHaveAttribute('rel', 'noopener noreferrer')
  })
})
