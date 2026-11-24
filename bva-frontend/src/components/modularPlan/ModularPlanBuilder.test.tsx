import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { MotionProvider } from '../../context/MotionContext'
import ModularPlanBuilder from './ModularPlanBuilder'
import { PATHS } from '../../routing/paths'
import { MODULE_PRICES, PLAN_BASE_PRICE } from '../../config/modularPlan'
import { formatColones } from '../../utils/modularPlan'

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
    expect(screen.getByRole('heading', { name: /Qué tipo de negocio/ })).toBeInTheDocument()
  })

  it('activar un módulo lo muestra en el panel y sube la mensualidad', () => {
    renderBuilder()
    fireEvent.click(screen.getByRole('button', { name: /Otro tipo de negocio/ }))
    next()
    expect(panel().queryByText('Inventario')).not.toBeInTheDocument()
    const inventory = screen.getByRole('switch', { name: 'Inventario' })
    expect(inventory).toHaveAttribute('aria-checked', 'false')

    fireEvent.click(inventory)
    expect(inventory).toHaveAttribute('aria-checked', 'true')
    expect(panel().getAllByText('Inventario').length).toBeGreaterThan(0)
    expect(panel().getByText('Recién activado')).toBeInTheDocument()
    const total = formatColones(PLAN_BASE_PRICE + MODULE_PRICES.inventario)
    expect(screen.getAllByText(total).length).toBeGreaterThan(0)

    fireEvent.click(inventory)
    expect(panel().queryByText('Inventario')).not.toBeInTheDocument()
  })

  it('el resumen lleva a contacto con el plan y la mensualidad escritos', () => {
    renderBuilder()
    fireEvent.click(screen.getByRole('button', { name: /Salón de belleza/ }))
    next()
    next()
    expect(screen.getByRole('heading', { name: 'Su plan mensual' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Quiero este plan' }))
    const state = screen.getByTestId('contact-state').textContent ?? ''
    expect(state).toContain('Citas y reservas')
    expect(state).toContain('Mensualidad estimada')
  })
})
