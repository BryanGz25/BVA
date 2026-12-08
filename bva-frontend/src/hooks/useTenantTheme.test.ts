import { describe, expect, it } from 'vitest'
import { TestBed } from '@angular/core/testing'
import { useTenantTheme } from './useTenantTheme'
import { renderHook, waitFor } from '../test/hook'

describe('useTenantTheme', () => {
  it('inyecta el acento del cliente y lo quita al destruirse, sin tocar el fondo', async () => {
    const root = document.documentElement.style
    const state = renderHook(() => useTenantTheme('clinica-vida'))
    await waitFor(() => expect(state().tenant?.name).toBe('Clínica Vida'))
    await waitFor(() => expect(root.getPropertyValue('--accent')).toBe('#14b8a6'))
    expect(root.getPropertyValue('--ink')).toBe('')
    TestBed.resetTestingModule()
    expect(root.getPropertyValue('--accent')).toBe('')
  })
})
