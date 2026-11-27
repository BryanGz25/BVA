import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { MotionProvider } from '../../context/MotionContext'
import ModularPlanBuilder from './ModularPlanBuilder'
import { PATHS } from '../../routing/paths'
import { MONTHLY_CAP } from '../../config/pricing'
import { applyBilling, formatColones } from '../../utils/pricing'

function ContactProbe() {
  const { state } = useLocation()
  return <pre data-testid="contact-state">{JSON.stringify(state)}</pre>
}

function renderBuilder() {
  render(
    <MotionProvider>
      <MemoryRouter initialEntries={[PATHS.modularPlan]}>
        <Routes>
          <Route path={PATHS.modularPlan} element={<ModularPlanBuilder />} />
          <Route path={PATHS.contact} element={<ContactProbe />} />
        </Routes>
      </MemoryRouter>
    </MotionProvider>,
  )
}

const next = () => fireEvent.click(screen.getByRole('button', { name: /Siguiente/ }))
const panel = () => within(screen.getByRole('region', { name: /panel de administración/ }))

describe('armado del plan modular', () => {
  beforeEach(() => window.localStorage.clear())

  it('pide elegir un rubro antes de avanzar', () => {
    renderBuilder()
    next()
    expect(screen.getByRole('alert')).toHaveTextContent(/Elija el tipo de negocio/)
  })

  it('la plantilla "Todo incluido" activa todo y respeta el tope mensual', () => {
    renderBuilder()
    fireEvent.click(screen.getByRole('button', { name: /Taller o servicio técnico/ }))
    next()
    fireEvent.click(screen.getByRole('button', { name: /Todo incluido/ }))
    expect(panel().getAllByText('Agentes de inteligencia artificial').length).toBeGreaterThan(0)
    // Pago anual por defecto: el tope mensual pagado en 10 cuotas, repartido en 12 meses.
    const capPerMonth = formatColones(applyBilling(MONTHLY_CAP, 'anual').perMonth)
    expect(screen.getAllByText(capPerMonth).length).toBeGreaterThan(0)
  })

  it('activar un módulo lo muestra en el panel y se puede probar ahí mismo', () => {
    renderBuilder()
    fireEvent.click(screen.getByRole('button', { name: /Otro tipo de negocio/ }))
    next()
    next()
    const inventory = screen.getByRole('switch', { name: 'Turismo: propiedades y reservas' })
    expect(inventory).toHaveAttribute('aria-checked', 'false')
    fireEvent.click(inventory)
    expect(inventory).toHaveAttribute('aria-checked', 'true')
    expect(panel().getByText('Recién activado')).toBeInTheDocument()

    expect(panel().getByText('34')).toBeInTheDocument()
    fireEvent.click(panel().getByRole('button', { name: 'Simular reserva' }))
    expect(panel().getByText('35')).toBeInTheDocument()
    expect(panel().getByText(/Reserva 1 · habitación doble/)).toBeInTheDocument()
  })

  it('los filtros muestran sugeridos, activos o un grupo', () => {
    renderBuilder()
    fireEvent.click(screen.getByRole('button', { name: /Salón de belleza/ }))
    fireEvent.click(screen.getByRole('button', { name: /Módulos/ }))
    expect(screen.getByRole('tab', { name: /Sugeridos/ })).toHaveAttribute('aria-selected', 'true')
    expect(
      screen.queryByRole('switch', { name: 'Turismo: propiedades y reservas' }),
    ).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: /Inteligencia artificial/ }))
    expect(
      screen.getByRole('switch', { name: 'Agentes de inteligencia artificial' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('switch', { name: 'Citas y agenda' })).not.toBeInTheDocument()
  })

  it('la tarjeta "Agregar módulos" del panel lleva al paso de módulos', () => {
    renderBuilder()
    fireEvent.click(screen.getByRole('button', { name: /Restaurante o cafetería/ }))
    fireEvent.click(panel().getByRole('button', { name: /Agregar módulos/ }))
    expect(screen.getByRole('heading', { name: 'Active lo que necesita' })).toBeInTheDocument()
  })

  it('la marca cambia el nombre del panel y el resumen lleva a contacto con todo escrito', () => {
    renderBuilder()
    fireEvent.click(screen.getByRole('button', { name: /Salón de belleza/ }))
    next()
    next()
    next()
    fireEvent.change(screen.getByLabelText('Nombre de su negocio'), {
      target: { value: 'Estudio Bella' },
    })
    expect(panel().getAllByText('Estudio Bella').length).toBeGreaterThan(0)
    next()
    expect(screen.getByRole('heading', { name: 'Su plan' })).toBeInTheDocument()
    expect(screen.getByText(/Tope mensual/)).toHaveTextContent(formatColones(MONTHLY_CAP))
    fireEvent.click(screen.getByRole('button', { name: 'Quiero este plan' }))
    const state = screen.getByTestId('contact-state').textContent ?? ''
    expect(state).toContain('Estudio Bella')
    expect(state).toContain('Citas y agenda')
    expect(state).toContain('Mensualidad estimada')
  })
})
