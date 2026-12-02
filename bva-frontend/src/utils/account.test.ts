import { describe, expect, it } from 'vitest'
import { failureMessage, passwordProblem, registerProblem, slugify } from './account'
import { HttpError } from '../services/httpClient'
import { account, httpErrors } from '../content/es'

const valid = { companyName: 'Panadería Sol', slug: 'panaderia-sol', fullName: 'Sofía Mora', email: 'sofia@sol.cr', password: 'ClaveSegura2026', terms: true, privacy: true }

describe('cuenta', () => {
  it('arma el identificador del negocio sin tildes ni espacios', () => {
    expect(slugify('  Panadería El Sol S.A. ')).toBe('panaderia-el-sol-s-a')
    expect(slugify('¡¡¡')).toBe('')
  })

  it('valida la contraseña y su repetición', () => {
    expect(passwordProblem('corta')).toBe(account.errors.password)
    expect(passwordProblem('á'.repeat(40))).toBe(account.errors.passwordLong)
    expect(passwordProblem('ClaveSegura', 'Otra clave')).toBe(account.errors.match)
    expect(passwordProblem('ClaveSegura', 'ClaveSegura')).toBeNull()
  })

  it('el registro exige aceptar términos y privacidad', () => {
    expect(registerProblem(valid)).toBeNull()
    expect(registerProblem({ ...valid, privacy: false })).toBe(account.errors.legal)
    expect(registerProblem({ ...valid, slug: 'Mal Slug' })).toBe(account.errors.slug)
    expect(registerProblem({ ...valid, email: 'no' })).toBe(account.errors.email)
  })

  it('muestra el mensaje del servidor o uno general', () => {
    expect(failureMessage(new HttpError('x', 409, 'Ese identificador ya está en uso'))).toBe('Ese identificador ya está en uso')
    expect(failureMessage(new HttpError('x', 429))).toBe(httpErrors.tooMany)
    expect(failureMessage(new TypeError('fetch'))).toBe(account.errors.network)
  })
})
