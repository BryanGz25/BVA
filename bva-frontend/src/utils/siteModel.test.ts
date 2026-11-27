import { describe, expect, it } from 'vitest'
import { draftFromTemplate } from './blankPreview'
import { extrasFor, hasChat, navFor, sectionsFor, siteFromDraft, type SiteModel } from './siteModel'
import { DEMO_TENANTS } from '../config/adminDemo'
import { siteFromTenant } from './adminBilling'

const blank = (plan: string): SiteModel =>
  siteFromDraft({ ...draftFromTemplate('cafeteria'), plan })
const modular = (modules: string[]): SiteModel => ({
  ...blank('negocio'),
  kind: 'modular',
  modules,
})

describe('páginas de los clientes: secciones', () => {
  it('la página blanca crece con el plan', () => {
    expect(sectionsFor(blank('basica'))).toEqual(['hero', 'items', 'contact'])
    expect(sectionsFor(blank('negocio'))).toHaveLength(5)
    const premium = sectionsFor(blank('premium'))
    expect(premium).toEqual(expect.arrayContaining(['gallery', 'faq', 'news']))
  })

  it('la página blanca nunca muestra secciones de módulos', () => {
    const all = ['booking', 'rooms', 'shop', 'promo', 'lead']
    for (const plan of ['basica', 'negocio', 'premium']) {
      expect(sectionsFor(blank(plan)).some((s) => all.includes(s))).toBe(false)
      expect(hasChat(blank(plan))).toBe(false)
    }
  })

  it('en la modular cada módulo activo agrega su sección', () => {
    const base = sectionsFor(modular([]))
    expect(base).toContain('items')
    expect(base).not.toContain('booking')
    const full = sectionsFor(
      modular(['crm', 'appointments', 'tourism', 'commerce', 'campaigns', 'ai_agents']),
    )
    expect(full[0]).toBe('promo')
    expect(full).toEqual(expect.arrayContaining(['booking', 'rooms', 'shop', 'lead']))
    expect(full).not.toContain('items')
    expect(hasChat(modular(['ai_agents']))).toBe(true)
  })

  it('el menú usa las secciones que tiene la página, como máximo cinco', () => {
    const nav = navFor(sectionsFor(blank('premium')))
    expect(nav.length).toBeLessThanOrEqual(5)
    expect(nav.map((n) => n.id)).not.toContain('hero')
  })

  it('el turismo sin habitaciones propias usa las de ejemplo de hospedaje', () => {
    expect(extrasFor('turismo').rooms.length).toBeGreaterThan(0)
    expect(extrasFor('belleza').rooms.length).toBeGreaterThan(0)
    expect(extrasFor('no-existe').about.title).toBe(extrasFor('cafeteria').about.title)
  })
})

describe('páginas de los clientes: empresas del panel', () => {
  it('cada empresa de ejemplo tiene su propio diseño', () => {
    const layouts = new Set(DEMO_TENANTS.map((t) => siteFromTenant(t).layout))
    expect(layouts).toEqual(new Set(['clasico', 'moderno', 'editorial']))
  })

  it('la página de cada empresa respeta su tipo: plan en blancas, módulos en modulares', () => {
    const hotel = siteFromTenant(DEMO_TENANTS.find((t) => t.name === 'Hotel Selva Verde')!)
    expect(sectionsFor(hotel)).toEqual(expect.arrayContaining(['promo', 'rooms', 'lead']))
    expect(hasChat(hotel)).toBe(true)
    const taller = siteFromTenant(DEMO_TENANTS.find((t) => t.name === 'Taller Mecánico Rojas')!)
    expect(sectionsFor(taller)).toEqual(['hero', 'items', 'contact'])
  })
})
