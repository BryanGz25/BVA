import { expect, it } from 'vitest'
import { auditActionLabel } from './auditActions'

it('traduce acciones conocidas', () => {
  expect(auditActionLabel('auth.login.success')).toBe('Inició sesión')
  expect(auditActionLabel('tenant.update')).toBe('Editó la empresa')
})
it.each(['custom.action', 'toString', '__proto__'])('conserva el código desconocido %s', (code) => {
  expect(auditActionLabel(code)).toBe(code)
})
