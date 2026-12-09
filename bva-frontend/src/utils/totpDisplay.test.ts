import { describe, expect, it } from 'vitest'
import { digitsOnly, groupKey, recoveryFile, tidyRecovery } from './totpDisplay'

describe('utilidades del segundo factor', () => {
  it('agrupa la clave de a 4 caracteres para leerla sin errores', () => {
    expect(groupKey('ABCDEFGHJKLMNPQR')).toBe('ABCD EFGH JKLM NPQR')
    expect(groupKey('ABCDEF')).toBe('ABCD EF')
    expect(groupKey('')).toBe('')
  })

  it('el código de 6 dígitos descarta lo que no es número y lo que sobra', () => {
    expect(digitsOnly('123 456')).toBe('123456')
    expect(digitsOnly('12-34-56-78')).toBe('123456')
    expect(digitsOnly('abc')).toBe('')
  })

  it('el código de recuperación se escribe en mayúsculas y con su guion', () => {
    expect(tidyRecovery('abcd2345')).toBe('ABCD-2345')
    expect(tidyRecovery('ab')).toBe('AB')
    expect(tidyRecovery('abcd-23 45-xx')).toBe('ABCD-2345')
    expect(tidyRecovery('')).toBe('')
  })

  it('el archivo de códigos lleva uno por línea', () => {
    expect(recoveryFile(['AAAA-2222', 'BBBB-3333'])).toBe('AAAA-2222\nBBBB-3333\n')
  })
})
