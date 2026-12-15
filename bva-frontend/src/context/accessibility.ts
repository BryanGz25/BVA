import { DOCUMENT } from '@angular/common'
import { Injectable, effect, inject, signal } from '@angular/core'
import { readStorage, writeStorage } from '../utils/storage'

const KEY = 'bva:accesibilidad'

/** Tamaño del texto: 0 normal, 1 grande, 2 muy grande. */
export type TextSize = 0 | 1 | 2
export type AccessibilityPrefs = { text: TextSize; contrast: boolean; motion: boolean; links: boolean }
export const DEFAULT_PREFS: AccessibilityPrefs = Object.freeze({ text: 0, contrast: false, motion: false, links: false })

/** Lee lo guardado sin romper si falta, está dañado o viene de una versión anterior. */
export function parsePrefs(raw: string | null): AccessibilityPrefs {
  try {
    const value = JSON.parse(raw ?? '{}') as Partial<AccessibilityPrefs>
    const text = value.text === 1 || value.text === 2 ? value.text : 0
    return { text, contrast: value.contrast === true, motion: value.motion === true, links: value.links === true }
  } catch {
    return { ...DEFAULT_PREFS }
  }
}

/**
 * Preferencias de accesibilidad de la persona (texto más grande, alto contraste, menos movimiento y
 * enlaces subrayados). Se recuerdan en este navegador y se aplican como atributos `data-a11y-*` en
 * <html>; las reglas están en styles.css. Una sola instancia para todo el sitio.
 */
@Injectable({ providedIn: 'root' })
export class AccessibilityService {
  readonly prefs = signal<AccessibilityPrefs>(parsePrefs(readStorage(KEY)))

  constructor() {
    const root = inject(DOCUMENT).documentElement
    effect(() => {
      const p = this.prefs()
      const set = (name: string, on: boolean, value = '') => (on ? root.setAttribute(name, value) : root.removeAttribute(name))
      set('data-a11y-text', p.text > 0, String(p.text))
      set('data-a11y-contrast', p.contrast)
      set('data-a11y-motion', p.motion)
      set('data-a11y-links', p.links)
    })
  }

  update(change: Partial<AccessibilityPrefs>) {
    this.prefs.update((p) => ({ ...p, ...change }))
    writeStorage(KEY, JSON.stringify(this.prefs()))
  }

  reset() {
    this.prefs.set({ ...DEFAULT_PREFS })
    writeStorage(KEY, JSON.stringify(DEFAULT_PREFS))
  }
}
