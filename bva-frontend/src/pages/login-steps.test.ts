import { TestBed } from '@angular/core/testing'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LoginPage } from './login-page'
import { EXTERNAL_NAVIGATION } from '../context/externalNavigation'
import { mockApi, type MockResponse } from '../test/api'
import { click, findByLabelText, findByRole, findByText, render, routeTo, screen, type, waitFor } from '../test/render'

const fill = (label: RegExp, value: string) => type(screen.getByLabelText(label), value)
const press = (name: RegExp) => click(screen.getByRole('button', { name }))

type Route = (method: string, url: string, body: unknown) => MockResponse | undefined
/** Respuestas por omisión de la API; cada prueba agrega las suyas. `google` activa el botón de Google. */
const api = (extra: Route = () => undefined, { google = false }: { google?: boolean } = {}) =>
  mockApi((method, url, body) => {
    if (url.endsWith('/auth/methods')) return { body: { google } }
    return extra(method, url, body)
  })

const goTo = vi.fn()
async function show(url = '/ingresar') {
  TestBed.configureTestingModule({ providers: [{ provide: EXTERNAL_NAVIGATION, useValue: goTo }] })
  const router = await routeTo(url)
  await render(LoginPage)
  return router
}

const enterCredentials = async () => {
  await fill(/Correo/, 'angel@bva.cr')
  await fill(/^Contraseña/, 'secreta-muy-larga-123')
  await press(/Ingresar →/)
}

beforeEach(() => {
  window.localStorage.clear()
  goTo.mockClear()
})
afterEach(() => vi.unstubAllGlobals())

describe('equipo de BVA: la contraseña sola no abre sesión', () => {
  it('pide el código de la app y solo entra al panel de administración al verificarlo', async () => {
    const calls = api((_m, url) => (url.endsWith('/auth/login') ? { body: { kind: 'mfa' } } : undefined))
    const router = await show()
    await enterCredentials()
    expect(await findByRole('heading', { name: 'Verificación en dos pasos' })).toBeInTheDocument()
    // Con la contraseña correcta todavía no hay sesión: sigue en el ingreso.
    expect(router.url).toBe('/ingresar')
    expect(screen.queryByLabelText(/^Contraseña/)).not.toBeInTheDocument()

    // Lo que se escribe se limpia a 6 dígitos (se pega con espacios o guiones).
    await fill(/Código de 6 dígitos/, '123 456-9')
    expect(screen.getByLabelText(/Código de 6 dígitos/)).toHaveValue('123456')
    calls.calls.length = 0
    await press(/Verificar →/)
    await waitFor(() => expect(calls.to('POST', '/admin/auth/mfa')[0]?.body).toEqual({ code: '123456' }))
    await waitFor(() => expect(router.url).toBe('/admin'))
  })

  it('con un código incorrecto avisa y no entra', async () => {
    api((_m, url) => {
      if (url.endsWith('/auth/login')) return { body: { kind: 'mfa' } }
      if (url.endsWith('/admin/auth/mfa')) return { status: 401, body: { error: 'x' } }
      return undefined
    })
    const router = await show()
    await enterCredentials()
    await findByLabelText(/Código de 6 dígitos/)
    await fill(/Código de 6 dígitos/, '000000')
    await press(/Verificar →/)
    expect(await findByText(/El código no es válido o ya venció/)).toBeInTheDocument()
    expect(router.url).toBe('/ingresar')
  })

  it('permite usar un código de recuperación (se escribe en mayúsculas y con su guion)', async () => {
    const calls = api((_m, url) => (url.endsWith('/auth/login') ? { body: { kind: 'mfa' } } : undefined))
    const router = await show()
    await enterCredentials()
    await click(await findByRole('button', { name: 'Usar un código de recuperación' }))
    await fill(/Código de recuperación/, 'abcd2345')
    expect(screen.getByLabelText(/Código de recuperación/)).toHaveValue('ABCD-2345')
    await press(/Verificar →/)
    await waitFor(() => expect(calls.to('POST', '/admin/auth/mfa')[0]?.body).toEqual({ code: 'ABCD-2345' }))
    await waitFor(() => expect(router.url).toBe('/admin'))
  })

  it('volver cancela el paso en el servidor y regresa a la contraseña', async () => {
    const calls = api((_m, url) => (url.endsWith('/auth/login') ? { body: { kind: 'mfa' } } : undefined))
    await show()
    await enterCredentials()
    await click(await findByRole('button', { name: 'Volver al inicio de sesión' }))
    await waitFor(() => expect(calls.to('POST', '/auth/challenge/cancel')).toHaveLength(1))
    expect(await screen.findByLabelText(/^Contraseña/)).toHaveValue('')
  })

  it('primera vez: muestra la clave, pide el primer código, entrega los códigos de recuperación y espera la confirmación', async () => {
    const copied = vi.fn()
    vi.stubGlobal('navigator', { clipboard: { writeText: copied } })
    const codes = ['AAAA-2222', 'BBBB-3333', 'CCCC-4444', 'DDDD-5555', 'EEEE-6666', 'FFFF-7777', 'GGGG-8888', 'HHHH-9999', 'JJJJ-2345', 'KKKK-6789']
    const calls = api((_m, url) => {
      if (url.endsWith('/auth/login')) return { body: { kind: 'mfa_setup' } }
      if (url.endsWith('/admin/auth/mfa/setup')) return { body: { secret: 'ABCDEFGHJKLMNPQR', otpauthUrl: 'otpauth://totp/BVA:angel%40bva.cr?secret=ABCDEFGHJKLMNPQR' } }
      if (url.endsWith('/admin/auth/mfa/confirm')) return { body: { recoveryCodes: codes } }
      return undefined
    })
    const router = await show()
    await enterCredentials()
    expect(await findByRole('heading', { name: 'Configure su app autenticadora' })).toBeInTheDocument()
    expect(await findByText('ABCD EFGH JKLM NPQR')).toBeInTheDocument()

    await fill(/Código de 6 dígitos/, '654321')
    await press(/Activar y entrar →/)
    await waitFor(() => expect(calls.to('POST', '/admin/auth/mfa/confirm')[0]?.body).toEqual({ code: '654321' }))
    expect(await findByRole('heading', { name: 'Guarde sus códigos de recuperación' })).toBeInTheDocument()
    for (const code of codes) expect(screen.getByText(code)).toBeInTheDocument()

    // No se entra al panel hasta confirmar que se guardaron.
    const next = screen.getByRole('button', { name: /Continuar al panel/ })
    expect(next).toBeDisabled()
    expect(router.url).toBe('/ingresar')
    await click(screen.getByLabelText('Ya guardé mis códigos en un lugar seguro'))
    await click(screen.getByRole('button', { name: /Continuar al panel/ }))
    await waitFor(() => expect(router.url).toBe('/admin'))
  })

  it('si no se pudo preparar la clave, lo dice y deja volver', async () => {
    api((_m, url) => {
      if (url.endsWith('/auth/login')) return { body: { kind: 'mfa_setup' } }
      if (url.endsWith('/admin/auth/mfa/setup')) return { status: 401, body: { error: 'x' } }
      return undefined
    })
    await show()
    await enterCredentials()
    expect(await findByText('No se pudo preparar la clave. Vuelva a iniciar sesión.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Volver al inicio de sesión' })).toBeInTheDocument()
  })
})

describe('Continuar con Google', () => {
  it('el botón solo aparece si la API tiene Google configurado', async () => {
    api(undefined, { google: false })
    await show()
    expect(screen.queryByRole('button', { name: 'Continuar con Google' })).not.toBeInTheDocument()
    TestBed.resetTestingModule()
    api(undefined, { google: true })
    await show()
    expect(await findByRole('button', { name: 'Continuar con Google' })).toBeInTheDocument()
  })

  it('si la consulta de formas de ingreso falla, el botón queda oculto y la contraseña sigue sirviendo', async () => {
    api((_m, url) => (url.endsWith('/auth/methods') ? { status: 500 } : undefined))
    await show()
    expect(screen.queryByRole('button', { name: 'Continuar con Google' })).not.toBeInTheDocument()
    expect(screen.getByLabelText(/^Contraseña/)).toBeInTheDocument()
  })

  it('el botón lleva a la dirección de la API que redirige a Google', async () => {
    api(undefined, { google: true })
    await show()
    await click(await findByRole('button', { name: 'Continuar con Google' }))
    expect(goTo).toHaveBeenCalledTimes(1)
    expect(String(goTo.mock.calls[0]?.[0])).toMatch(/\/auth\/google\/start$/)
  })

  it('al volver de Google pide el código del correo (enmascarado) y solo entra con el correcto', async () => {
    let attempts = 0
    const calls = api((method, url) => {
      if (url.endsWith('/auth/google/pending')) return { body: { step: 'code', email: 'a***@selva.cr', resendInSeconds: 0, resendsLeft: 3 } }
      if (method === 'POST' && url.endsWith('/auth/google/verify')) return ++attempts === 1 ? { status: 401, body: { error: 'x' } } : { body: { kind: 'user' } }
      return undefined
    })
    const router = await show('/ingresar?google=code')
    expect(await findByRole('heading', { name: 'Revise su correo' })).toBeInTheDocument()
    expect(screen.getByText(/a\*\*\*@selva\.cr/)).toBeInTheDocument()
    // La dirección se limpia: el resultado de Google no queda en el historial.
    await waitFor(() => expect(router.url).toBe('/ingresar'))

    await fill(/Código del correo/, '111111')
    await press(/Verificar →/)
    expect(await findByText(/El código no es válido o ya venció/)).toBeInTheDocument()
    expect(router.url).toBe('/ingresar')

    await fill(/Código del correo/, '222222')
    await press(/Verificar →/)
    await waitFor(() => expect(calls.to('POST', '/auth/google/verify')[1]?.body).toEqual({ code: '222222' }))
    await waitFor(() => expect(router.url).toBe('/panel'))
  })

  it('si el correo está en varias empresas, se elige una y después llega el código', async () => {
    let chosen = false
    const calls = api((method, url) => {
      if (url.endsWith('/auth/google/pending')) {
        return chosen
          ? { body: { step: 'code', email: 'a***@dos.cr', resendInSeconds: 60, resendsLeft: 3 } }
          : { body: { step: 'choose', email: 'a***@dos.cr', tenants: [{ slug: 'norte', name: 'Empresa Norte' }, { slug: 'sur', name: 'Empresa Sur' }] } }
      }
      if (method === 'POST' && url.endsWith('/auth/google/choose')) {
        chosen = true
        return { body: { step: 'code' } }
      }
      return undefined
    })
    await show('/ingresar?google=choose')
    expect(await findByRole('heading', { name: 'Elija su negocio' })).toBeInTheDocument()
    await click(screen.getByRole('button', { name: /Empresa Sur/ }))
    await waitFor(() => expect(calls.to('POST', '/auth/google/choose')[0]?.body).toEqual({ tenantSlug: 'sur' }))
    expect(await findByRole('heading', { name: 'Revise su correo' })).toBeInTheDocument()
    // Acaba de enviarse un código: hay que esperar para pedir otro.
    expect(screen.getByRole('button', { name: /Podrá pedir otro código en \d+ s/ })).toBeDisabled()
  })

  it('reenviar el código avisa y vuelve a pedir la espera', async () => {
    const calls = api((method, url) => {
      if (url.endsWith('/auth/google/pending')) return { body: { step: 'code', email: 'a***@selva.cr', resendInSeconds: 0, resendsLeft: 3 } }
      if (method === 'POST' && url.endsWith('/auth/google/resend')) return { status: 204 }
      return undefined
    })
    await show('/ingresar?google=code')
    await click(await findByRole('button', { name: 'Enviar otro código' }))
    await waitFor(() => expect(calls.to('POST', '/auth/google/resend')).toHaveLength(1))
    expect(await findByText('Le enviamos otro código.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Podrá pedir otro código en \d+ s/ })).toBeDisabled()
  })

  it('un fallo al volver de Google se explica y la contraseña sigue disponible', async () => {
    api()
    await show('/ingresar?google=error')
    expect(await findByText(/No fue posible iniciar sesión con Google/)).toBeInTheDocument()
    expect(screen.getByLabelText(/^Contraseña/)).toBeInTheDocument()
  })

  it('cancelar avisa al servidor y regresa a la contraseña', async () => {
    const calls = api((_m, url) => (url.endsWith('/auth/google/pending') ? { body: { step: 'code', email: 'a***@selva.cr', resendInSeconds: 0, resendsLeft: 3 } } : undefined))
    await show('/ingresar?google=code')
    await click(await findByRole('button', { name: 'Cancelar y volver' }))
    await waitFor(() => expect(calls.to('POST', '/auth/challenge/cancel')).toHaveLength(1))
    expect(await screen.findByLabelText(/^Contraseña/)).toBeInTheDocument()
  })

  it('el código del correo es de seis dígitos: lo demás se descarta', async () => {
    api((_m, url) => (url.endsWith('/auth/google/pending') ? { body: { step: 'code', email: 'a***@selva.cr', resendInSeconds: 0, resendsLeft: 3 } } : undefined))
    await show('/ingresar?google=code')
    await findByLabelText(/Código del correo/)
    await fill(/Código del correo/, 'ab12-34 56789')
    expect(screen.getByLabelText(/Código del correo/)).toHaveValue('123456')
  })
})
