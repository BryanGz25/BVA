import { signal } from '@angular/core'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useGoogleLogin } from './useGoogleLogin'
import { useSecondFactor } from './useSecondFactor'
import type { LoginStatus } from './loginUi'
import { mockApi } from '../test/api'
import { flush, renderHook, waitFor } from '../test/hook'

const makeUi = () => ({ status: signal<LoginStatus>('idle'), message: signal('') })
afterEach(() => vi.unstubAllGlobals())

describe('segundo factor del equipo de BVA', () => {
  const make = () => {
    const ui = makeUi()
    const callbacks = { onSignedIn: vi.fn(), onLeft: vi.fn() }
    return { ui, ...callbacks, second: renderHook(() => useSecondFactor(ui, callbacks)) }
  }

  it('los códigos de recuperación no abren el panel hasta confirmar que se guardaron', () => {
    const { second, onSignedIn } = make()
    second.finish()
    expect(onSignedIn).not.toHaveBeenCalled()
    second.saved.set(true)
    second.finish()
    expect(onSignedIn).toHaveBeenCalledTimes(1)
  })

  it('cambiar entre la app y la recuperación limpia el campo y el aviso', () => {
    const { second, ui } = make()
    second.setCode('12 34 56')
    expect(second.code()).toBe('123456')
    ui.status.set('error')
    ui.message.set('x')
    second.toggleRecovery()
    expect(second.recoveryMode()).toBe(true)
    expect(second.code()).toBe('')
    expect(ui.message()).toBe('')
    second.setCode('abcd2345')
    expect(second.code()).toBe('ABCD-2345')
  })

  it('un error de red o de intentos se explica distinto', async () => {
    const { second, ui } = make()
    await second.begin('verify')
    second.setCode('111111')
    mockApi(() => ({ status: 429, body: { error: 'x' } }))
    await second.submit(new Event('submit'))
    expect(ui.message()).toMatch(/Demasiados intentos/)
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    second.setCode('222222')
    await second.submit(new Event('submit'))
    expect(ui.message()).toMatch(/No se pudo conectar/)
    expect(ui.status()).toBe('error')
  })

  it('no envía un campo vacío', async () => {
    const { second } = make()
    await second.begin('verify')
    const api = mockApi(() => ({}))
    await second.submit(new Event('submit'))
    expect(api.calls).toHaveLength(0)
  })

  it('cancelar vuelve a la contraseña aunque no haya conexión', async () => {
    const { second, onLeft } = make()
    await second.begin('verify')
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await second.cancel()
    expect(second.stage()).toBe('off')
    expect(onLeft).toHaveBeenCalledTimes(1)
  })

  it('el secreto y los códigos se borran de la memoria al salir', async () => {
    const { second } = make()
    mockApi((_m, url) => (url.endsWith('/mfa/setup') ? { body: { secret: 'ABCDEFGHJKLMNPQR', otpauthUrl: 'otpauth://x' } } : undefined))
    await second.begin('setup')
    expect(second.secret()).toBe('ABCDEFGHJKLMNPQR')
    second.recoveryCodes.set(['AAAA-2222'])
    await second.cancel()
    expect(second.secret()).toBe('')
    expect(second.otpauthUrl()).toBe('')
    expect(second.recoveryCodes()).toEqual([])
  })
})

describe('Continuar con Google', () => {
  const make = (google = true) => {
    const ui = makeUi()
    const callbacks = { onSignedIn: vi.fn(), onLeft: vi.fn() }
    const api = mockApi((method, url) => {
      if (url.endsWith('/auth/methods')) return { body: { google } }
      if (url.endsWith('/auth/google/pending')) return { body: { step: 'code', email: 'a***@selva.cr', resendInSeconds: 0, resendsLeft: 1 } }
      if (method === 'POST' && url.endsWith('/auth/google/resend')) return { status: 204 }
      return undefined
    })
    return { ui, ...callbacks, api, google: renderHook(() => useGoogleLogin(ui, callbacks)) }
  }

  it('solo se activa si la API lo confirma', async () => {
    const on = make(true)
    await flush()
    await waitFor(() => expect(on.google.enabled()).toBe(true))
    const off = make(false)
    await flush()
    expect(off.google.enabled()).toBe(false)
  })

  it('no se puede reenviar sin reenvíos disponibles ni durante la espera', async () => {
    const { google, api } = make()
    await google.resume('code')
    expect(google.resendsLeft()).toBe(1)
    await google.resend()
    expect(api.to('POST', '/auth/google/resend')).toHaveLength(1)
    // Ahora hay que esperar 60 s…
    expect(google.resendIn()).toBe(60)
    await google.resend()
    expect(api.to('POST', '/auth/google/resend')).toHaveLength(1)
    // …y aunque la espera termine, ya no quedan reenvíos.
    google.resendIn.set(0)
    expect(google.resendsLeft()).toBe(0)
    await google.resend()
    expect(api.to('POST', '/auth/google/resend')).toHaveLength(1)
  })

  it('un código de menos de 6 dígitos no se envía', async () => {
    const { google, api } = make()
    await google.resume('code')
    google.setCode('12345')
    await google.submit(new Event('submit'))
    expect(api.to('POST', '/auth/google/verify')).toHaveLength(0)
  })

  it('un fallo al consultar el paso se muestra como error de Google', async () => {
    const ui = makeUi()
    mockApi((_m, url) => (url.endsWith('/auth/google/pending') ? { status: 404 } : undefined))
    const google = renderHook(() => useGoogleLogin(ui, { onSignedIn: vi.fn(), onLeft: vi.fn() }))
    await google.resume('code')
    expect(ui.status()).toBe('error')
    expect(ui.message()).toMatch(/No fue posible iniciar sesión con Google/)
    expect(google.stage()).toBe('off')
  })
})
