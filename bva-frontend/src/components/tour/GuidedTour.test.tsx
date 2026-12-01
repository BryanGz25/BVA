import { beforeEach, describe, expect, it } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import { MotionProvider } from '../../context/MotionContext'
import ModularPlanBuilder from '../modularPlan/ModularPlanBuilder'
import CookieNotice from '../layout/CookieNotice'
import { PATHS } from '../../routing/paths'

function renderPlan() {
  return render(
    <MotionProvider>
      <MemoryRouter initialEntries={[PATHS.modularPlan]}>
        <ModularPlanBuilder />
        <CookieNotice />
      </MemoryRouter>
    </MotionProvider>,
  )
}

describe('recorrido guiado', () => {
  beforeEach(() => window.localStorage.clear())

  it('se ofrece la primera vez, avanza, retrocede y se cierra con Esc', () => {
    renderPlan()
    fireEvent.click(screen.getByRole('button', { name: 'Ver cómo funciona' }))
    const dialog = () => within(screen.getByRole('dialog', { name: 'Recorrido guiado' }))
    expect(dialog().getByText('1 de 6')).toBeInTheDocument()
    fireEvent.click(dialog().getByRole('button', { name: 'Siguiente' }))
    expect(dialog().getByText('2 de 6')).toBeInTheDocument()
    fireEvent.click(dialog().getByRole('button', { name: 'Atrás' }))
    expect(dialog().getByText('1 de 6')).toBeInTheDocument()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'Recorrido guiado' })).not.toBeInTheDocument()
  })

  it('al cerrarlo queda «¿Cómo funciona?» para verlo otra vez, y se recuerda', () => {
    const { unmount } = renderPlan()
    fireEvent.click(screen.getByRole('button', { name: 'Ahora no' }))
    expect(screen.getByRole('button', { name: /Cómo funciona/ })).toBeInTheDocument()
    unmount()
    renderPlan()
    expect(screen.queryByRole('button', { name: 'Ver cómo funciona' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Cómo funciona/ }))
    expect(screen.getByRole('dialog', { name: 'Recorrido guiado' })).toBeInTheDocument()
  })

  it('el último paso termina el recorrido', () => {
    renderPlan()
    fireEvent.click(screen.getByRole('button', { name: 'Ver cómo funciona' }))
    const dialog = () => within(screen.getByRole('dialog', { name: 'Recorrido guiado' }))
    for (let i = 0; i < 5; i += 1) fireEvent.click(dialog().getByRole('button', { name: 'Siguiente' }))
    fireEvent.click(dialog().getByRole('button', { name: '¡Empezar!' }))
    expect(screen.queryByRole('dialog', { name: 'Recorrido guiado' })).not.toBeInTheDocument()
  })

  it('empezar el recorrido aparta el aviso de cookies', () => {
    renderPlan()
    expect(screen.getByRole('region', { name: 'Aviso de cookies' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Ver cómo funciona' }))
    expect(screen.queryByRole('region', { name: 'Aviso de cookies' })).not.toBeInTheDocument()
  })
})

describe('aviso de cookies', () => {
  beforeEach(() => window.localStorage.clear())

  it('solo informa: se cierra con «Entendido» o al cambiar de página, y no vuelve', () => {
    const tree = (
      <MemoryRouter initialEntries={['/']}>
        <Link to="/servicios">Ir</Link>
        <Routes>
          <Route path="*" element={<CookieNotice />} />
        </Routes>
      </MemoryRouter>
    )
    const { unmount } = render(tree)
    expect(screen.getByRole('region', { name: 'Aviso de cookies' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('link', { name: 'Ir' }))
    expect(screen.queryByRole('region', { name: 'Aviso de cookies' })).not.toBeInTheDocument()
    unmount()
    render(tree)
    expect(screen.queryByRole('region', { name: 'Aviso de cookies' })).not.toBeInTheDocument()
  })
})
