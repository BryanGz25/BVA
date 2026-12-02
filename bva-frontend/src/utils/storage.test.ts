import { afterEach, describe, expect, it, vi } from 'vitest'
import { readStorage, removeStorage, writeStorage } from './storage'

describe('almacenamiento seguro', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    window.localStorage.clear()
  })

  it('guarda, lee y borra', () => {
    expect(writeStorage('bva:prueba', 'hola')).toBe(true)
    expect(readStorage('bva:prueba')).toBe('hola')
    removeStorage('bva:prueba')
    expect(readStorage('bva:prueba')).toBeNull()
  })

  it('no rompe cuando el navegador bloquea el almacenamiento', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('bloqueado')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('bloqueado')
    })
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('bloqueado')
    })
    expect(readStorage('x')).toBeNull()
    expect(writeStorage('x', '1')).toBe(false)
    expect(() => removeStorage('x')).not.toThrow()
  })
})
