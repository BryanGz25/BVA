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

  it('ya no pide el identificador del negocio', () => {
    renderLogin()
    expect(screen.queryByLabelText(/Identificador/)).not.toBeInTheDocument()
  })

  it('el cliente entra a su panel solo con su correo y su contraseña', async () => {
    loginMock.mockResolvedValue({ kind: 'user' })
    renderLogin()
    type(/Correo/, 'laura@selva.cr')
    type(/^Contraseña/, 'secreta123')
    submit()
    expect(loginMock).toHaveBeenCalledWith({ email: 'laura@selva.cr', password: 'secreta123', tenantSlug: undefined })
    expect(await screen.findByText('Panel del cliente', {}, { timeout: 2000 })).toBeInTheDocument()
  })

  it('el equipo de BVA usa el mismo formulario: el servidor dice que es super administrador', async () => {
    loginMock.mockResolvedValue({ kind: 'super_admin' })
    renderLogin()
    type(/Correo/, 'angel@bva.cr')
    type(/^Contraseña/, 'secreta123')
    submit()
    expect(await screen.findByText('Panel de BVA', {}, { timeout: 2000 })).toBeInTheDocument()
  })

  it('con cuenta en varios negocios, elige a cuál entrar', async () => {
    loginMock.mockResolvedValueOnce({ kind: 'choose', tenants: [{ slug: 'uno', name: 'Negocio Uno' }, { slug: 'dos', name: 'Negocio Dos' }] })
    loginMock.mockResolvedValueOnce({ kind: 'user' })
    renderLogin()
    type(/Correo/, 'ana@correo.cr')
    type(/^Contraseña/, 'secreta123')
    submit()
    fireEvent.click(await screen.findByRole('button', { name: /Negocio Dos/ }))
    await waitFor(() => expect(loginMock).toHaveBeenLastCalledWith({ email: 'ana@correo.cr', password: 'secreta123', tenantSlug: 'dos' }))
    expect(await screen.findByText('Panel del cliente', {}, { timeout: 2000 })).toBeInTheDocument()
  })

  it('con verificación en dos pasos pide el código y lo reenvía con el mismo ingreso', async () => {
    const { HttpError } = await import('../services/httpClient')
    loginMock.mockRejectedValueOnce(new HttpError('Error HTTP 401', 401, 'Escriba el código', 'two_factor_required'))
    loginMock.mockRejectedValueOnce(new HttpError('Error HTTP 401', 401, 'No', 'two_factor_invalid'))
    loginMock.mockResolvedValueOnce({ kind: 'super_admin' })
    renderLogin()
    type(/Correo/, 'angel@bva.cr')
    type(/^Contraseña/, 'ClaveSegura2026')
    submit()
    expect(await screen.findByText(/verificación en dos pasos/)).toBeInTheDocument()
    type(/Código de su app/, '123 456')
    submit()
    expect(await screen.findByText(/El código no es correcto/)).toBeInTheDocument()
    expect(screen.getByLabelText(/Código de su app/)).toHaveValue('')
    type(/Código de su app/, '654321')
    submit()
    await waitFor(() => expect(loginMock).toHaveBeenLastCalledWith({ email: 'angel@bva.cr', password: 'ClaveSegura2026', tenantSlug: undefined, code: '654321' }))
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
