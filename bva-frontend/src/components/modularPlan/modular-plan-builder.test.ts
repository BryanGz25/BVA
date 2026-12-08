import { Component } from '@angular/core'
import { beforeEach, describe, expect, it } from 'vitest'
import { within } from '@testing-library/dom'
import { ModularPlanBuilder } from './modular-plan-builder'
import { PATHS } from '../../routing/paths'
import { MONTHLY_CAP } from '../../config/pricing'
import { applyBilling, formatColones } from '../../utils/pricing'
import { click, currentState, renderRoutes, screen, type, waitFor } from '../../test/render'

@Component({ selector: 'bva-test-contact', template: '' })
class Contact {}

const show = () =>
  renderRoutes([{ path: PATHS.modularPlan.slice(1), component: ModularPlanBuilder }, { path: PATHS.contact.slice(1), component: Contact }], PATHS.modularPlan)
const next = () => click(screen.getByRole('button', { name: /Siguiente/ }))
const panel = () => within(screen.getByRole('region', { name: /panel de administración/ }))

describe('armado del plan modular', () => {
  beforeEach(() => window.localStorage.clear())

  it('pide elegir un rubro antes de avanzar', async () => {
    await show()
    await next()
    expect(screen.getByRole('alert')).toHaveTextContent(/Elija el tipo de negocio/)
  })

  it('la plantilla "Todo incluido" activa todo y respeta el tope mensual', async () => {
    await show()
    await click(screen.getByRole('button', { name: /Taller o servicio técnico/ }))
    await next()
    await click(screen.getByRole('button', { name: /Todo incluido/ }))
    expect(panel().getAllByText('Agentes de inteligencia artificial').length).toBeGreaterThan(0)
    // Pago anual por defecto: el tope mensual pagado en 10 cuotas, repartido en 12 meses.
    const capPerMonth = formatColones(applyBilling(MONTHLY_CAP, 'anual').perMonth)
    expect(screen.getAllByText(capPerMonth).length).toBeGreaterThan(0)
  })

  it('activar un módulo lo muestra en el panel y se puede probar ahí mismo', async () => {
    await show()
    await click(screen.getByRole('button', { name: /Otro tipo de negocio/ }))
    await next()
    await next()
    const inventory = screen.getByRole('switch', { name: 'Turismo: propiedades y reservas' })
    expect(inventory).toHaveAttribute('aria-checked', 'false')
    await click(inventory)
    expect(inventory).toHaveAttribute('aria-checked', 'true')
    expect(panel().getByText('Recién activado')).toBeInTheDocument()

    expect(panel().getByText('34')).toBeInTheDocument()
    await click(panel().getByRole('button', { name: 'Simular reserva' }))
    expect(panel().getByText('35')).toBeInTheDocument()
    expect(panel().getByText(/Reserva 1 · habitación doble/)).toBeInTheDocument()
  })

  it('los filtros muestran sugeridos, activos o un grupo', async () => {
    await show()
    await click(screen.getByRole('button', { name: /Salón de belleza/ }))
    await click(screen.getByRole('button', { name: /Módulos/ }))
    expect(screen.getByRole('tab', { name: /Sugeridos/ })).toHaveAttribute('aria-selected', 'true')
    expect(screen.queryByRole('switch', { name: 'Turismo: propiedades y reservas' })).not.toBeInTheDocument()
    await click(screen.getByRole('tab', { name: /Inteligencia artificial/ }))
    expect(screen.getByRole('switch', { name: 'Agentes de inteligencia artificial' })).toBeInTheDocument()
    expect(screen.queryByRole('switch', { name: 'Citas y agenda' })).not.toBeInTheDocument()
  })

  it('la tarjeta "Agregar módulos" del panel lleva al paso de módulos', async () => {
    await show()
    await click(screen.getByRole('button', { name: /Restaurante o cafetería/ }))
    await click(panel().getByRole('button', { name: /Agregar módulos/ }))
    expect(screen.getByRole('heading', { name: 'Active lo que necesita' })).toBeInTheDocument()
  })

  it('la marca cambia el nombre del panel y el resumen lleva a contacto con todo escrito', async () => {
    await show()
    await click(screen.getByRole('button', { name: /Salón de belleza/ }))
    await next()
    await next()
    await next()
    await type(screen.getByLabelText('Nombre de su negocio'), 'Estudio Bella')
    expect(panel().getAllByText('Estudio Bella').length).toBeGreaterThan(0)
    await next()
    expect(screen.getByRole('heading', { name: 'Su plan' })).toBeInTheDocument()
    expect(screen.getByText(/Tope mensual/)).toHaveTextContent(formatColones(MONTHLY_CAP))
    await click(screen.getByRole('button', { name: 'Quiero este plan' }))
    await waitFor(async () => expect(JSON.stringify(await currentState())).toContain('Estudio Bella'))
    const state = JSON.stringify(await currentState())
    expect(state).toContain('Citas y agenda')
    expect(state).toContain('Mensualidad estimada')
  })
})
