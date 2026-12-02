import { beforeEach, describe, expect, it } from 'vitest'
import { clearSession, isAuthError, markSession, readSession } from './sessionStore'
import { HttpError } from '../services/httpClient'

describe('marca de sesión en el navegador', () => {
  beforeEach(() => window.localStorage.clear())

  it('deja de contar cuando pasa el plazo de inactividad', () => {
    markSession('panel', 0)
    expect(readSession(60_000)).toBe('panel')
    expect(readSession(5 * 60_000)).toBeNull()
  })

  it('solo borra la marca del mismo tipo', () => {
    markSession('admin', 0)
    clearSession('panel')
    expect(readSession(1000)).toBe('admin')
    clearSession('admin')
    expect(readSession(1000)).toBeNull()
  })

  it('distingue un rechazo del servidor de un fallo de red', () => {
    expect(isAuthError(new HttpError('x', 401))).toBe(true)
    expect(isAuthError(new HttpError('x', 403))).toBe(true)
    expect(isAuthError(new HttpError('x', 500))).toBe(false)
    expect(isAuthError(new TypeError('Failed to fetch'))).toBe(false)
  })
})
