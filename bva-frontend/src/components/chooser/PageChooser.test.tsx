import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { MotionProvider } from '../../context/MotionContext'
import PageChooser from './PageChooser'
import ModularPlanBuilder from '../modularPlan/ModularPlanBuilder'
import BlankPreviewBuilder from '../blankPreview/BlankPreviewBuilder'
import { PATHS } from '../../routing/paths'

function renderChooser() {
  render(
    <MotionProvider>
      <MemoryRouter initialEntries={[PATHS.services]}>
        <Routes>
          <Route path={PATHS.services} element={<PageChooser />} />
          <Route path={PATHS.modularPlan} element={<ModularPlanBuilder />} />
          <Route path={PATHS.blankPreview} element={<BlankPreviewBuilder />} />
        </Routes>
      </MemoryRouter>
    </MotionProvider>,
  )
}

const need = (name: RegExp) => fireEvent.click(screen.getByRole('checkbox', { name }))

describe('ayuda para elegir', () => {
  beforeEach(() => window.localStorage.clear())

  it('recomienda al instante y abre el plan modular con los módulos ya activos', () => {
    renderChooser()
    expect(screen.getByText(/Marque al menos una opción/)).toBeInTheDocument()
    need(/^Recibir citas/)
    need(/Publicar promociones/)
    fireEvent.click(screen.getByRole('radio', { name: 'Salón de belleza o spa' }))
    expect(screen.getByText('Página modular')).toBeInTheDocument()
    expect(screen.getByText('Citas y agenda')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Armar mi plan con esto/ }))
    expect(screen.getByRole('heading', { name: 'Active lo que necesita' })).toBeInTheDocument()
    expect(screen.getByRole('switch', { name: 'Citas y agenda' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
    expect(screen.getByRole('switch', { name: 'Promociones y campañas' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
  })

  it('si solo quiere mostrar su negocio, lleva a la página blanca con la plantilla de su rubro', () => {
    renderChooser()
    need(/Mostrar mi negocio/)
    fireEvent.click(screen.getByRole('radio', { name: 'Taller o servicio técnico' }))
    expect(screen.getByText('Página blanca Negocio')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Ver cómo quedaría mi página/ }))
    expect(screen.getByRole('heading', { name: 'Su marca' })).toBeInTheDocument()
    expect(screen.getByLabelText('Nombre del negocio')).toHaveValue('Taller Hermanos Mora')
  })
})
