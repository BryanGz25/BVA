import { beforeEach, describe, expect, it } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useFirstVisitOffer } from './useFirstVisitOffer'

describe('invitación «¿Primera vez aquí?»', () => {
  beforeEach(() => window.localStorage.clear())

  it('se ofrece una sola vez en todo el sitio', () => {
    const first = renderHook(() => useFirstVisitOffer('bva:tour:agentes'))
    expect(first.result.current.visible).toBe(true)
    first.rerender()
    expect(first.result.current.visible).toBe(true)
    first.unmount()
    const second = renderHook(() => useFirstVisitOffer('bva:tour:galeria'))
    expect(second.result.current.visible).toBe(false)
  })
})
