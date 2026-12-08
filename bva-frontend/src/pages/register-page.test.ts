import { describe, expect, it } from 'vitest'
import { RegisterPage } from './register-page'
import { click, render, routeTo, screen, type } from '../test/render'

const next = () => click(screen.getByRole('button', { name: /Continuar/ }))

describe('registro en dos pasos', () => {
  it('no pasa al segundo paso sin el nombre de la empresa', async () => {
    await routeTo('/')
    await render(RegisterPage)
    await next()
    expect(screen.getByRole('heading', { name: 'Su empresa' })).toBeInTheDocument()
    expect(screen.getByText('Complete todos los campos.')).toBeInTheDocument()
  })

  it('no pide identificador del negocio y pasa a «Su acceso»', async () => {
    await routeTo('/')
    await render(RegisterPage)
    await type(screen.getByLabelText('Nombre de la empresa'), 'Panadería El Sol')
    expect(screen.queryByLabelText(/Identificador/)).not.toBeInTheDocument()
    await click(screen.getByLabelText('Comercio'))
    await next()
    expect(screen.getByRole('heading', { name: 'Su acceso' })).toBeInTheDocument()
    expect(screen.getByLabelText('Su nombre completo')).toBeInTheDocument()
    await click(screen.getByRole('button', { name: /Atrás/ }))
    expect(screen.getByLabelText('Nombre de la empresa')).toHaveValue('Panadería El Sol')
    expect(screen.getByLabelText('Comercio')).toBeChecked()
  })
})
