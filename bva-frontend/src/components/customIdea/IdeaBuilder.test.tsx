import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { MotionProvider } from '../../context/MotionContext'
import IdeaBuilder from './IdeaBuilder'
import PathChooser from '../story/PathChooser'
import { PATHS } from '../../routing/paths'

function ContactProbe() {
  const { state } = useLocation()
  return <pre data-testid="contact-state">{JSON.stringify(state)}</pre>
}

function renderIdea() {
  render(
    <MotionProvider>
      <MemoryRouter initialEntries={[PATHS.customIdea]}>
        <Routes>
          <Route path={PATHS.customIdea} element={<IdeaBuilder />} />
          <Route path={PATHS.contact} element={<ContactProbe />} />
        </Routes>
      </MemoryRouter>
    </MotionProvider>,
  )
}

const next = () => fireEvent.click(screen.getByRole('button', { name: 'Siguiente →' }))

describe('Construyamos su idea', () => {
  beforeEach(() => window.localStorage.clear())

  it('pide responder antes de avanzar', () => {
    renderIdea()
    next()
    expect(screen.getByRole('alert')).toHaveTextContent(/Marque al menos una opción/)
  })

  it('sugiere el camino más simple según lo que marca', () => {
    renderIdea()
    fireEvent.click(screen.getByRole('checkbox', { name: /Solo una página para mostrar mi negocio/ }))
    expect(screen.getByText('Quizá le basta una página blanca')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('checkbox', { name: /Un asistente con IA/ }))
    expect(screen.getByText('La página modular ya hace parte de esto')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('checkbox', { name: /Una aplicación para celular/ }))
    expect(screen.getByText('Esto es para una solución a la medida')).toBeInTheDocument()
  })

  it('completa los cinco pasos y envía la idea al contacto, sin ser una compra', () => {
    renderIdea()
    fireEvent.click(screen.getByRole('checkbox', { name: /Un sistema para mi negocio/ }))
    next()
    fireEvent.change(screen.getByLabelText(/Su idea o problema/), { target: { value: 'Quiero ver mi inventario desde el celular.' } })
    next()
    fireEvent.click(screen.getByRole('checkbox', { name: 'Mi equipo' }))
    next()
    fireEvent.click(screen.getByRole('radio', { name: 'Sin prisa' }))
    fireEvent.click(within(screen.getByRole('radiogroup', { name: /presupuesto/ })).getByRole('radio', { name: 'Aún no lo sé' }))
    next()
    expect(screen.getByRole('heading', { name: 'Revise su idea y envíela' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Enviar mi idea' }))
    const state = JSON.parse(screen.getByTestId('contact-state').textContent ?? '{}')
    expect(state.prefill.offering).toBe('custom')
    expect(state.prefill.message).toContain('inventario desde el celular')
  })
})

describe('tres caminos', () => {
  it('lleva a la página blanca, la modular y la idea a la medida', () => {
    render(
      <MemoryRouter>
        <PathChooser />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: /Armar mi página blanca/ })).toHaveAttribute('href', PATHS.blankPreview)
    expect(screen.getByRole('link', { name: /Armar mi plan/ })).toHaveAttribute('href', PATHS.modularPlan)
    expect(screen.getByRole('link', { name: /Contar mi idea/ })).toHaveAttribute('href', PATHS.customIdea)
  })
})
