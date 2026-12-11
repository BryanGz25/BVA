import { describe, expect, it } from 'vitest'
import { AGENT_OFFERS } from '../config/agents'
import { DEMO_BUSINESSES } from '../config/agentDemos'
import { GALLERY_EXAMPLES } from '../config/gallery'
import { defaultBusiness, demoScript, demoSite, demoTotal } from './agentDemo'

describe('agentDemo', () => {
  it('cada agente del catálogo tiene su demostración con cada negocio de ejemplo', () => {
    for (const agent of AGENT_OFFERS) {
      for (const business of DEMO_BUSINESSES) {
        const script = demoScript(agent.id, business)
        expect(script, `${agent.id} con ${business}`).not.toBeNull()
        expect(script!.steps.length).toBeGreaterThan(0)
        expect(script!.output.length).toBeGreaterThan(0)
        expect(script!.output.join(' ')).not.toContain('undefined')
      }
    }
  })

  it('usa los datos reales de la página de ejemplo', () => {
    const site = demoSite('cafeteria')
    expect(site.name).toBe('Café La Esquina')
    const script = demoScript('atencion', 'cafeteria')!
    expect(script.input).toContain(site.items[0]!.name.toLowerCase())
    expect(script.output[0]).toContain(site.items[0]!.price)
  })

  it('cada negocio enlaza a un ejemplo que existe en la galería', () => {
    const ids = new Set(GALLERY_EXAMPLES.map((e) => e.id))
    for (const business of DEMO_BUSINESSES) expect(ids.has(demoSite(business).galleryId)).toBe(true)
  })

  it('arranca con el negocio que mejor lo muestra y cuenta sus partes', () => {
    expect(defaultBusiness('reservas')).toBe('turismo')
    expect(defaultBusiness('desconocido')).toBe('salud')
    expect(demoTotal(demoScript('logistica', 'cafeteria')!)).toBe(5)
    expect(demoScript('seguimiento', 'salud')).toBeNull()
  })
})
