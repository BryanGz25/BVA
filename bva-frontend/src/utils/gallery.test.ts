import { describe, expect, it } from 'vitest'
import { GALLERY_EXAMPLES } from '../config/gallery'
import { blankPreview, modularPlan } from '../content/es'
import { exampleSite, exampleTarget, filterExamples, galleryTemplates } from './gallery'
import { sectionsFor } from './siteModel'
import { PATHS } from '../routing/paths'

describe('galería de ejemplos', () => {
  it('cada ejemplo usa una plantilla, un rubro y módulos que existen', () => {
    const templates = new Set(blankPreview.templates.map((t) => t.id))
    const businesses = new Set(modularPlan.businesses.map((b) => b.id))
    const modules = new Set(modularPlan.modules.map((m) => m.id))
    for (const e of GALLERY_EXAMPLES) {
      expect(templates.has(e.template), e.id).toBe(true)
      if (e.kind === 'modular') {
        expect(businesses.has(e.business ?? ''), e.id).toBe(true)
        e.modules?.forEach((m) => expect(modules.has(m), `${e.id}:${m}`).toBe(true))
      }
    }
    expect(new Set(GALLERY_EXAMPLES.map((e) => e.id)).size).toBe(GALLERY_EXAMPLES.length)
  })

  it('el sitio de un ejemplo modular muestra las secciones de sus módulos', () => {
    const turismo = GALLERY_EXAMPLES.find((e) => e.id === 'turismo-reservas')!
    expect(sectionsFor(exampleSite(turismo))).toEqual(expect.arrayContaining(['promo', 'rooms', 'lead']))
    const basica = GALLERY_EXAMPLES.find((e) => e.id === 'salud-basica')!
    expect(sectionsFor(exampleSite(basica))).toEqual(['hero', 'items', 'contact'])
  })

  it('filtra por tipo y por rubro', () => {
    expect(filterExamples({ kind: 'todos', template: 'todos' })).toHaveLength(GALLERY_EXAMPLES.length)
    expect(filterExamples({ kind: 'blanca', template: 'todos' }).every((e) => e.kind === 'blanca')).toBe(true)
    expect(filterExamples({ kind: 'modular', template: 'belleza' }).map((e) => e.id)).toEqual(['salon-citas'])
    expect(galleryTemplates().map((t) => t.id)).toContain('turismo')
  })

  it('«Usar este ejemplo» abre el asistente que corresponde, ya armado', () => {
    const blanca = exampleTarget(GALLERY_EXAMPLES[0])
    expect(blanca).toEqual({ to: PATHS.blankPreview, state: { template: 'cafeteria', plan: 'negocio' } })
    const modular = exampleTarget(GALLERY_EXAMPLES.find((e) => e.kind === 'modular')!)
    expect(modular.to).toBe(PATHS.modularPlan)
    expect(modular.state).toMatchObject({ preset: { business: 'restaurante' } })
  })
})
