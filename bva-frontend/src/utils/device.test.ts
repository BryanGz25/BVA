import { describe, expect, it } from 'vitest'
import { shouldSaveResources } from './device'
import { showsScene, showsWhatsappButton } from '../config/routes'
import { PATHS } from '../routing/paths'

describe('recursos del fondo 3D', () => {
  it('se omite con ahorro de datos o poca memoria', () => {
    expect(shouldSaveResources({ connection: { saveData: true } })).toBe(true)
    expect(shouldSaveResources({ deviceMemory: 2 })).toBe(true)
    expect(shouldSaveResources({ deviceMemory: 8 })).toBe(false)
    expect(shouldSaveResources({})).toBe(false)
  })

  it('solo va en las páginas de marketing', () => {
    expect(showsScene(PATHS.home)).toBe(true)
    expect(showsScene(PATHS.services)).toBe(true)
    for (const path of [PATHS.panel, PATHS.admin, PATHS.login, PATHS.tracking, PATHS.terms, PATHS.privacy, PATHS.cookies]) {
      expect(showsScene(path)).toBe(false)
      expect(showsScene(`${path}/`)).toBe(false)
    }
  })

  it('el botón flotante de WhatsApp no sale en las áreas privadas', () => {
    expect(showsWhatsappButton(PATHS.panel)).toBe(false)
    expect(showsWhatsappButton(PATHS.admin)).toBe(false)
    expect(showsWhatsappButton(PATHS.home)).toBe(true)
  })
})
