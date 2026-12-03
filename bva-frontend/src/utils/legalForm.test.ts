import { describe, expect, it } from 'vitest'
import { toLegalInput } from './legalForm'

const ok = { version: '2026-12-03', title: 'Términos', body: 'Texto' }

describe('toLegalInput', () => {
  it('limpia espacios y acepta una versión válida', () => {
    expect(toLegalInput({ ...ok, title: '  Términos  ' })).toEqual(ok)
  })

  it('rechaza versión con espacios, campos vacíos y texto demasiado largo', () => {
    for (const bad of [{ version: 'v 1' }, { version: '' }, { title: ' ' }, { body: '' }, { body: 'a'.repeat(40_001) }]) {
      expect(typeof toLegalInput({ ...ok, ...bad })).toBe('string')
    }
  })
})
