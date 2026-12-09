import { beforeEach, describe, expect, it } from 'vitest'
import { LoginPage } from './login-page'
import { mockApi } from '../test/api'
import { click, findByRole, render, routeTo, screen, type, waitFor } from '../test/render'

const fill = (label: RegExp, value: string) => type(screen.getByLabelText(label), value)
const submit = () => click(screen.getByRole('button', { name: /Ingresar →/ }))

async function show() {
  const router = await routeTo('/ingresar')
  await render(LoginPage)
  return router
}

describe('inicio de sesión', () => {
  beforeEach(() => window.localStorage.clear())

  it('sin correo o contraseña no envía nada', async () => {
    const api = mockApi(() => ({ body: {} }))
    await show()
    await fill(/Correo/, 'laura@selva.cr')
    await submit()
    expect(screen.getByText('Escriba su correo y su contraseña.')).toBeInTheDocument()
    // (la consulta de las formas de ingreso disponibles no cuenta: no envía nada de la persona)
    expect(api.to('POST', '/auth/login')).toHaveLength(0)
  })

  it('es un solo formulario: no pregunta cómo ingresa ni pide identificador', async () => {
    await show()
    expect(screen.queryByText('¿Cómo ingresa?')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Equipo BVA')).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/Identificador/)).not.toBeInTheDocument()
  })

  it('no deja ver cómo entra el equipo de BVA', async () => {
    await show()
    await fill(/Correo/, 'angel@bva.cr')
    expect(screen.queryByText(/Equipo BVA|admin\.bva\.cr|lo deja vacío/)).not.toBeInTheDocument()
  })

  it('el cliente entra a su panel solo con su correo y su contraseña', async () => {
    const api = mockApi((_m, url) => (url.endsWith('/auth/login') ? { body: { kind: 'user' } } : undefined))
    const router = await show()
    await fill(/Correo/, 'laura@selva.cr')
    await fill(/^Contraseña/, 'secreta123')
    await submit()
    expect(api.to('POST', '/auth/login')[0]?.body).toEqual({ email: 'laura@selva.cr', password: 'secreta123' })
    await waitFor(() => expect(router.url).toBe('/panel'))
  })

  it('con cuenta en varios negocios, elige a cuál entrar', async () => {
    let n = 0
    const api = mockApi((_m, url) => {
      if (!url.endsWith('/auth/login')) return undefined
      n += 1
      return {
        body:
          n === 1
            ? { kind: 'choose', tenants: [{ slug: 'uno', name: 'Negocio Uno' }, { slug: 'dos', name: 'Negocio Dos' }] }
            : { kind: 'user' },
      }
    })
    const router = await show()
    await fill(/Correo/, 'ana@correo.cr')
    await fill(/^Contraseña/, 'secreta123')
    await submit()
    await click(await findByRole('button', { name: /Negocio Dos/ }))
    await waitFor(() => expect(api.to('POST', '/auth/login')[1]?.body).toEqual({ email: 'ana@correo.cr', password: 'secreta123', tenantSlug: 'dos' }))
    await waitFor(() => expect(router.url).toBe('/panel'))
  })

  it('la contraseña se puede mostrar', async () => {
    await show()
    const input = screen.getByLabelText(/^Contraseña/)
    expect(input).toHaveAttribute('type', 'password')
    await click(screen.getByRole('button', { name: 'Mostrar contraseña' }))
    expect(input).toHaveAttribute('type', 'text')
  })
})
