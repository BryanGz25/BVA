import { TestBed } from '@angular/core/testing'
import { afterEach, describe, expect, it } from 'vitest'
import { AccessibilityService, parsePrefs } from './accessibility'
import { MotionService } from './motion'
import { flush } from '../test/hook'

afterEach(() => {
  localStorage.clear()
  for (const name of ['data-a11y-text', 'data-a11y-contrast', 'data-a11y-motion', 'data-a11y-links']) document.documentElement.removeAttribute(name)
})

describe('preferencias de accesibilidad', () => {
  it('lee lo guardado sin romper si falta o está dañado', () => {
    expect(parsePrefs(null)).toEqual({ text: 0, contrast: false, motion: false, links: false })
    expect(parsePrefs('{roto')).toEqual({ text: 0, contrast: false, motion: false, links: false })
    expect(parsePrefs('{"text":2,"links":true,"motion":"si"}')).toEqual({ text: 2, contrast: false, motion: false, links: true })
  })

  it('aplica cada opción a <html>, la recuerda y «reducir movimiento» detiene las animaciones del sitio', async () => {
    const service = TestBed.inject(AccessibilityService)
    const motion = TestBed.inject(MotionService)
    service.update({ text: 1, contrast: true, motion: true })
    await flush()
    const root = document.documentElement
    expect(root.getAttribute('data-a11y-text')).toBe('1')
    expect(root.hasAttribute('data-a11y-contrast')).toBe(true)
    expect(root.hasAttribute('data-a11y-links')).toBe(false)
    expect(motion.reduced()).toBe(true)
    expect(parsePrefs(localStorage.getItem('bva:accesibilidad'))).toMatchObject({ text: 1, contrast: true, motion: true })

    service.reset()
    await flush()
    expect(root.hasAttribute('data-a11y-text')).toBe(false)
    expect(motion.reduced()).toBe(false)
  })
})
