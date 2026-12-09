import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { MotionProvider } from '../context/MotionContext'
import AdminPage from './AdminPage'
import { PATHS } from '../routing/paths'

function renderAdmin() {
  render(
    <MotionProvider>
      <MemoryRouter initialEntries={[PATHS.admin]}>
        <Routes>
          <Route path={`${PATHS.admin}/*`} element={<AdminPage />} />
          <Route path={PATHS.login} element={<p>Página de ingreso</p>} />
        </Routes>
      </MemoryRouter>
    </MotionProvider>,
  )
}

const offline = () =>
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

describe('panel de super administrador', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('sin sesión lleva a iniciar sesión', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 401 })))
    renderAdmin()
    expect(await screen.findByText('Página de ingreso')).toBeInTheDocument()
  })

  it('con sesión muestra quién entró y permite cerrarla', async () => {
    const admin = { id: '1', email: 'admin@bva.cr', fullName: 'Ana Admin', role: 'super_admin' }
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ admin }), { status: 200 })),
    )
    renderAdmin()
    expect(await screen.findByText(/Sesión de Ana Admin/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeInTheDocument()
  })

  it('sin servidor muestra la demostración y se puede ver la página de una empresa', async () => {
    offline()
    renderAdmin()
    expect(await screen.findByText(/Sin conexión con el servidor/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Empresas' }))
    expect(screen.getByText('8 empresas')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /^Página modular/ }))
    expect(screen.getByText('4 empresas')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /^Todas/ }))

    fireEvent.click(screen.getByRole('button', { name: 'Ver Café La Esquina' }))
    expect(screen.getByRole('heading', { name: 'Café La Esquina' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Página de Café La Esquina' })).toBeInTheDocument()
    expect(screen.getByText('cafe-la-esquina.com')).toBeInTheDocument()
  })

  it('agregar una empresa la deja en prueba y abre su detalle', async () => {
    offline()
    renderAdmin()
    await screen.findByText(/Sin conexión/)
    fireEvent.click(screen.getByRole('button', { name: 'Empresas' }))
    fireEvent.click(screen.getByRole('button', { name: /Agregar empresa/ }))
    fireEvent.change(screen.getByLabelText('Nombre de la empresa'), {
      target: { value: 'Ferretería El Tornillo' },
    })
    fireEvent.change(screen.getByLabelText('Correo del responsable'), {
      target: { value: 'ventas@eltornillo.cr' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Página modular' }))
    fireEvent.click(screen.getByRole('button', { name: 'Crear empresa' }))
    expect(screen.getByRole('status')).toHaveTextContent(
      'Ferretería El Tornillo quedó creada en periodo de prueba.',
    )
    expect(screen.getByRole('heading', { name: 'Ferretería El Tornillo' })).toBeInTheDocument()
    expect(screen.getAllByText('En prueba').length).toBeGreaterThan(0)
  })

  it('un pago pendiente se puede marcar como pagado', async () => {
    offline()
    renderAdmin()
    await screen.findByText(/Sin conexión/)
    fireEvent.click(screen.getByRole('button', { name: 'Pagos' }))
    fireEvent.click(screen.getByRole('button', { name: /Pendientes/ }))
    const table = screen.getByRole('table')
    const before = within(table).getAllByRole('button', { name: 'Marcar como pagado' }).length
    fireEvent.click(within(table).getAllByRole('button', { name: 'Marcar como pagado' })[0])
    expect(within(table).queryAllByRole('button', { name: 'Marcar como pagado' })).toHaveLength(
      before - 1,
    )
  })
  it('muestra la página completa de una empresa modular, con su diseño y sus módulos', async () => {
    offline()
    renderAdmin()
    await screen.findByText(/Sin conexión/)
    fireEvent.click(screen.getByRole('button', { name: 'Empresas' }))
    fireEvent.click(screen.getByRole('button', { name: 'Ver Hotel Selva Verde' }))
    const page = () => within(screen.getByRole('region', { name: 'Página de Hotel Selva Verde' }))
    expect(
      page().getByText('Disponibilidad en tiempo real. Reserve en línea en menos de un minuto.'),
    ).toBeInTheDocument()
    expect(screen.getByText(/Hospedaje · módulo Turismo/)).toBeInTheDocument()
    expect(screen.getByText(/Chat del asistente · módulo/)).toBeInTheDocument()

    fireEvent.click(page().getAllByRole('button', { name: 'Reservar' })[0])
    expect(page().getByText('Reservada ✓')).toBeInTheDocument()

    expect(screen.getByRole('button', { name: /^Editorial/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    fireEvent.click(screen.getByRole('button', { name: /^Moderno/ }))
    expect(screen.getByRole('button', { name: /^Moderno/ })).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(screen.getByRole('button', { name: /Pantalla completa/ }))
    expect(screen.getByRole('dialog', { name: 'Página de Hotel Selva Verde' })).toBeInTheDocument()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(
      screen.queryByRole('dialog', { name: 'Página de Hotel Selva Verde' }),
    ).not.toBeInTheDocument()
  })

  it('la página blanca muestra solo las secciones de su plan', async () => {
    offline()
    renderAdmin()
    await screen.findByText(/Sin conexión/)
    fireEvent.click(screen.getByRole('button', { name: 'Empresas' }))
    fireEvent.click(screen.getByRole('button', { name: 'Ver Taller Mecánico Rojas' }))
    expect(screen.getByText(/Según el plan Básica/)).toBeInTheDocument()
    const page = within(screen.getByRole('region', { name: 'Página de Taller Mecánico Rojas' }))
    expect(page.queryByText('Preguntas frecuentes')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', { name: 'Premium' }))
    expect(
      within(screen.getByRole('region', { name: 'Página de Taller Mecánico Rojas' })).getByText(
        'Preguntas frecuentes',
      ),
    ).toBeInTheDocument()
  })
})
