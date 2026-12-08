import { beforeEach, describe, expect, it } from 'vitest'
import { TestBed } from '@angular/core/testing'
import { useFirstVisitOffer } from './useFirstVisitOffer'
import { renderHook } from '../test/hook'

describe('invitación «¿Primera vez aquí?»', () => {
  beforeEach(() => window.localStorage.clear())

  it('se ofrece una sola vez en todo el sitio', () => {
    const first = renderHook(() => useFirstVisitOffer('bva:tour:agentes'))
    expect(first.visible()).toBe(true)
    TestBed.tick()
    expect(first.visible()).toBe(true)
    TestBed.resetTestingModule()
    const second = renderHook(() => useFirstVisitOffer('bva:tour:galeria'))
    expect(second.visible()).toBe(false)
  })
})
