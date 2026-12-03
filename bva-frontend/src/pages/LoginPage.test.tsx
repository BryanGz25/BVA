import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { MotionProvider } from '../context/MotionContext'
import { PATHS } from '../routing/paths'
import LoginPage from './LoginPage'

const loginMock = vi.hoisted(() => vi.fn())
vi.mock('../services/authService', async (original) => ({
  ...(await original<typeof import('../services/authService')>()),
  login: loginMock,
}))

function renderLogin() {
  render(
    <MotionProvider>
      <MemoryRouter initialEntries={[PATHS.login]}>
        <Routes>
          <Route path={PATHS.login} element={<LoginPage />} />
          <Route path={PATHS.panel} element={<p>Panel del cliente</p>} />
          <Route path={PATHS.admin} element={<p>Panel de BVA</p>} />
        </Routes>
      </MemoryRouter>
    </MotionProvider>,
  )
}

const type = (label: RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const submit = () => fireEvent.click(screen.getByRole('button', { name: /Ingresar →/ }))

describe('inicio de sesión', () => {
  beforeEach(() => loginMock.mockReset())

  it('sin correo o contraseña no envía nada', () => {
    renderLogin()
    type(/Identificador del negocio/, 'hotel-selva-verde')
    type(/Correo/, 'laura@selva.cr')
    submit()
    expect(screen.getByText('Escriba su correo y su contraseña.')).toBeInTheDocument()
    expect(loginMock).not.toHaveBeenCalled()
  })

  it('ya no pregunta «¿Cómo ingresa?»: es un solo formulario', () => {
    renderLogin()
    expect(screen.queryByText('¿Cómo ingresa?')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Equipo BVA')).not.toBeInTheDocument()
  })

  it('no deja ver cómo entra el equipo de BVA', () => {
    renderLogin()
    type(/Correo/, 'angel@bva.cr')
    expect(screen.queryByText(/Equipo BVA|admin\.bva\.cr|lo deja vacío/)).not.toBeInTheDocument()
  })

  it('el cliente entra a su panel con su negocio', async () => {
    loginMock.mockResolvedValue(undefined)
    renderLogin()
    type(/Identificador del negocio/, ' hotel-selva-verde ')
    type(/Correo/, 'laura@selva.cr')
    type(/^Contraseña/, 'secreta123')
    submit()
    expect(loginMock).toHaveBeenCalledWith({ tenant: 'hotel-selva-verde', email: 'laura@selva.cr', password: 'secreta123' })
    expect(await screen.findByText('Panel del cliente', {}, { timeout: 2000 })).toBeInTheDocument()
  })

  it('el equipo de BVA deja el negocio vacío y entra al super administrador', async () => {
    loginMock.mockResolvedValue(undefined)
    renderLogin()
    type(/Correo/, 'angel@bva.cr')
    type(/^Contraseña/, 'secreta123')
    submit()
    await waitFor(() => expect(loginMock).toHaveBeenCalledWith(expect.objectContaining({ tenant: '' })))
    expect(await screen.findByText('Panel de BVA', {}, { timeout: 2000 })).toBeInTheDocument()
  })

  it('la contraseña se puede mostrar', () => {
    renderLogin()
    const input = screen.getByLabelText(/^Contraseña/)
    expect(input).toHaveAttribute('type', 'password')
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar contraseña' }))
    expect(input).toHaveAttribute('type', 'text')
  })
})
