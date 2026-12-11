import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, within } from '@testing-library/dom'
import { AdminPage } from './admin-page'
import { PATHS } from '../routing/paths'
import { click, findByRole, findByText, render, routeTo, screen, type, waitFor } from '../test/render'
import { flush } from '../test/hook'

async function show() {
  const router = await routeTo(PATHS.admin)
  await render(AdminPage)
  return router
}

/** Sin servidor: espera a que baje la demostración (va en un bloque @defer). */
async function showDemo() {
  offline()
  await show()
  // La primera vez baja también los íconos del menú: en las pruebas puede tardar unos segundos.
  await waitFor(() => expect(document.querySelector('bva-admin-sections')).not.toBeNull(), 50_000)
}

const offline = () => vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

describe('panel de super administrador', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('sin sesión lleva a iniciar sesión', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 401 })))
    const router = await show()
    await waitFor(() => expect(router.url).toBe(PATHS.login))
  })

  it('con sesión muestra quién entró y permite cerrarla', async () => {
    const admin = { id: '1', email: 'admin@bva.cr', fullName: 'Ana Admin', role: 'super_admin' }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ admin }), { status: 200 })))
    await show()
    expect(await findByText(/Sesión de Ana Admin/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeInTheDocument()
  })

  it('sin servidor muestra la demostración y se puede ver la página de una empresa', async () => {
    await showDemo()
    expect(await findByText(/Sin conexión con el servidor/)).toBeInTheDocument()
    await click(await findByRole('button', { name: 'Empresas' }))
    expect(screen.getByText('8 empresas')).toBeInTheDocument()

    await click(screen.getByRole('button', { name: /^Página modular/ }))
    expect(screen.getByText('4 empresas')).toBeInTheDocument()
    await click(screen.getByRole('button', { name: /^Todas/ }))

    await click(screen.getByRole('button', { name: 'Ver Café La Esquina' }))
    expect(screen.getByRole('heading', { name: 'Café La Esquina' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Página de Café La Esquina' })).toBeInTheDocument()
    expect(screen.getByText('cafe-la-esquina.com')).toBeInTheDocument()
  }, 60_000)

  it('agregar una empresa la deja en prueba y abre su detalle', async () => {
    await showDemo()
    await findByText(/Sin conexión/)
    await click(await findByRole('button', { name: 'Empresas' }))
    await click(screen.getByRole('button', { name: /Agregar empresa/ }))
    await type(screen.getByLabelText('Nombre de la empresa'), 'Ferretería El Tornillo')
    await type(screen.getByLabelText('Correo del responsable'), 'ventas@eltornillo.cr')
    await click(screen.getByRole('button', { name: 'Página modular' }))
    await click(screen.getByRole('button', { name: 'Crear empresa' }))
    expect(screen.getByRole('status')).toHaveTextContent('Ferretería El Tornillo quedó creada en periodo de prueba.')
    expect(screen.getByRole('heading', { name: 'Ferretería El Tornillo' })).toBeInTheDocument()
    expect(screen.getAllByText('En prueba').length).toBeGreaterThan(0)
  })

  it('un pago pendiente se puede marcar como pagado', async () => {
    await showDemo()
    await findByText(/Sin conexión/)
    await click(await findByRole('button', { name: 'Pagos' }))
    await click(screen.getByRole('button', { name: /Pendientes/ }))
    const table = screen.getByRole('table')
    const before = within(table).getAllByRole('button', { name: 'Marcar como pagado' }).length
    await click(within(table).getAllByRole('button', { name: 'Marcar como pagado' })[0]!)
    expect(within(table).queryAllByRole('button', { name: 'Marcar como pagado' })).toHaveLength(before - 1)
  })

  it('muestra la página completa de una empresa modular, con su diseño y sus módulos', async () => {
    await showDemo()
    await findByText(/Sin conexión/)
    await click(await findByRole('button', { name: 'Empresas' }))
    await click(screen.getByRole('button', { name: 'Ver Hotel Selva Verde' }))
    const page = () => within(screen.getByRole('region', { name: 'Página de Hotel Selva Verde' }))
    expect(page().getByText('Disponibilidad en tiempo real. Reserve en línea en menos de un minuto.')).toBeInTheDocument()
    expect(screen.getByText(/Hospedaje · módulo Turismo/)).toBeInTheDocument()
    expect(screen.getByText(/Chat del asistente · módulo/)).toBeInTheDocument()

    await click(page().getAllByRole('button', { name: 'Reservar' })[0]!)
    expect(page().getByText('Reservada ✓')).toBeInTheDocument()

    expect(screen.getByRole('button', { name: /^Editorial/ })).toHaveAttribute('aria-pressed', 'true')
    await click(screen.getByRole('button', { name: /^Moderno/ }))
    expect(screen.getByRole('button', { name: /^Moderno/ })).toHaveAttribute('aria-pressed', 'true')

    await click(screen.getByRole('button', { name: /Pantalla completa/ }))
    expect(screen.getByRole('dialog', { name: 'Página de Hotel Selva Verde' })).toBeInTheDocument()
    fireEvent.keyDown(window, { key: 'Escape' })
    await flush()
    expect(screen.queryByRole('dialog', { name: 'Página de Hotel Selva Verde' })).not.toBeInTheDocument()
  })

  it('la página blanca muestra solo las secciones de su plan', async () => {
    await showDemo()
    await findByText(/Sin conexión/)
    await click(await findByRole('button', { name: 'Empresas' }))
    await click(screen.getByRole('button', { name: 'Ver Taller Mecánico Rojas' }))
    expect(screen.getByText(/Según el plan Básica/)).toBeInTheDocument()
    const page = within(screen.getByRole('region', { name: 'Página de Taller Mecánico Rojas' }))
    expect(page.queryByText('Preguntas frecuentes')).not.toBeInTheDocument()
    await click(screen.getByRole('radio', { name: 'Premium' }))
    expect(within(screen.getByRole('region', { name: 'Página de Taller Mecánico Rojas' })).getByText('Preguntas frecuentes')).toBeInTheDocument()
  })
})
