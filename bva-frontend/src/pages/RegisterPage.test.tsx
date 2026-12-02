import { describe, expect, it } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { MotionProvider } from '../context/MotionContext'
import RegisterPage from './RegisterPage'

function renderRegister() {
  render(
    <MotionProvider>
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    </MotionProvider>,
  )
}

const next = () => fireEvent.click(screen.getByRole('button', { name: /Continuar/ }))

describe('registro en dos pasos', () => {
  it('no pasa al segundo paso sin el nombre de la empresa', () => {
    renderRegister()
    next()
    expect(screen.getByRole('heading', { name: 'Su empresa' })).toBeInTheDocument()
    expect(screen.getByText('Complete todos los campos.')).toBeInTheDocument()
  })

  it('propone el identificador y pasa a «Su acceso»', () => {
    renderRegister()
    fireEvent.change(screen.getByLabelText('Nombre de la empresa'), { target: { value: 'Panadería El Sol' } })
    expect(screen.getByLabelText('Identificador del negocio')).toHaveValue('panaderia-el-sol')
    fireEvent.click(screen.getByLabelText('Comercio'))
    next()
    expect(screen.getByRole('heading', { name: 'Su acceso' })).toBeInTheDocument()
    expect(screen.getByLabelText('Su nombre completo')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Atrás/ }))
    expect(screen.getByLabelText('Nombre de la empresa')).toHaveValue('Panadería El Sol')
    expect(screen.getByLabelText('Comercio')).toBeChecked()
  })
})
