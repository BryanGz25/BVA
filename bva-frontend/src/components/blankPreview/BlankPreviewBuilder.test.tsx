import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { MotionProvider } from '../../context/MotionContext'
import BlankPreviewBuilder from './BlankPreviewBuilder'
import { PATHS } from '../../routing/paths'

function ContactProbe() {
  const { state } = useLocation()
  return <pre data-testid="contact-state">{JSON.stringify(state)}</pre>
}

function renderBuilder() {
  render(
    <MotionProvider>
      <MemoryRouter initialEntries={[PATHS.blankPreview]}>
        <Routes>
          <Route path={PATHS.blankPreview} element={<BlankPreviewBuilder />} />
          <Route path={PATHS.contact} element={<ContactProbe />} />
        </Routes>
      </MemoryRouter>
    </MotionProvider>,
  )
}

const next = () => fireEvent.click(screen.getByRole('button', { name: /Siguiente/ }))
const preview = () => within(screen.getByRole('region', { name: /Vista previa de la página/ }))

describe('editor guiado de la página blanca', () => {
  beforeEach(() => window.localStorage.clear())

  it('la plantilla elegida se ve al instante en la vista previa', () => {
    renderBuilder()
    fireEvent.click(screen.getByRole('button', { name: /Taller o servicio técnico/ }))
    expect(preview().getByText('Su carro en buenas manos')).toBeInTheDocument()
    expect(preview().getByText('Cambio de aceite')).toBeInTheDocument()
  })

  it('guía paso a paso, bloquea sin nombre y refleja lo que se escribe', () => {
    renderBuilder()
    next()
    expect(screen.getByRole('heading', { name: 'Su marca' })).toBeInTheDocument()
    const name = screen.getByLabelText('Nombre del negocio')
    fireEvent.change(name, { target: { value: '' } })
    next()
    expect(screen.getByRole('heading', { name: 'Su marca' })).toBeInTheDocument()
    expect(screen.getAllByText('Escriba el nombre de su negocio.').length).toBeGreaterThan(0)

    fireEvent.change(name, { target: { value: 'Pulpería La Amistad' } })
    expect(preview().getAllByText('Pulpería La Amistad').length).toBeGreaterThan(0)
    expect(preview().getByText('Está editando: Marca')).toBeInTheDocument()
    next()
    expect(screen.getByRole('heading', { name: 'Colores y letra' })).toBeInTheDocument()
  })

  it('tocar una parte de la página lleva al paso que la edita', () => {
    renderBuilder()
    fireEvent.click(preview().getByRole('button', { name: 'Editar los productos' }))
    expect(screen.getByRole('heading', { name: 'Productos o servicios' })).toBeInTheDocument()
    expect(preview().getByText('Está editando: Productos')).toBeInTheDocument()
  })

  it('"Empezar de nuevo" pide confirmación antes de borrar', () => {
    renderBuilder()
    fireEvent.click(screen.getByRole('button', { name: /Taller o servicio técnico/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Empezar de nuevo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(preview().getByText('Su carro en buenas manos')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Empezar de nuevo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Sí, empezar de nuevo' }))
    expect(preview().queryByText('Su carro en buenas manos')).not.toBeInTheDocument()
  })

  it('al final lleva a contacto con la elección escrita en el mensaje', async () => {
    renderBuilder()
    for (let i = 0; i < 6; i += 1) next()
    expect(screen.getByRole('heading', { name: 'Elija su plan y publique' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Premium/ }))
    expect(screen.getByText('cafe-la-esquina.com')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Básica/ }))
    expect(screen.getByText('cafe-la-esquina.bva.cr')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', { name: /Mensual/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Publicar vista previa' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Quiero esta página' }, { timeout: 8000 }),
    )
    const state = screen.getByTestId('contact-state').textContent ?? ''
    expect(state).toContain('Café La Esquina')
    expect(state).toContain('página blanca')
    expect(state).toContain('Plan: Básica')
    expect(state).toContain('Forma de pago: Mensual')
  }, 15_000)
})
