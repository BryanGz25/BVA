import { describe, expect, it } from 'vitest'
import { alternativeFor, modulesForNeeds, recommend } from './chooser'
import { startFromNavigation, initialState } from './blankPreview'
import { initialPlan, startPlanFromNavigation } from './modularPlan'

describe('ayuda para elegir: recomendación', () => {
  it('sin necesidades marcadas no recomienda nada', () => {
    expect(recommend([], 'belleza')).toBeNull()
  })

  it('si solo quiere mostrar su negocio, recomienda la página blanca con la plantilla de su rubro', () => {
    const rec = recommend(['mostrar'], 'taller')
    expect(rec).toMatchObject({ kind: 'blanca', plan: 'negocio', template: 'taller' })
    expect(rec?.reasons).toEqual(['mostrar mi negocio y que me escriban'])
  })

  it('si necesita funciones, recomienda la modular con los módulos que las resuelven', () => {
    const rec = recommend(['citas', 'promociones', 'mostrar'], 'belleza')
    expect(rec).toMatchObject({
      kind: 'modular',
      business: 'belleza',
      active: ['appointments', 'campaigns'],
    })
    expect(rec?.quote.perMonth).toBeGreaterThan(0)
  })

  it('traduce cada necesidad a módulos sin repetir y en el orden del catálogo', () => {
    expect(modulesForNeeds(['responder', 'vender', 'vender'])).toEqual(['commerce', 'ai_agents'])
  })

  it('ofrece la otra opción: de modular a blanca y de blanca a modular', () => {
    const modular = recommend(['citas'], 'profesional')!
    expect(alternativeFor(modular, 'profesional')).toMatchObject({
      kind: 'blanca',
      template: 'profesional',
    })
    const blanca = recommend(['mostrar'], 'restaurante')!
    expect(alternativeFor(blanca, 'restaurante')).toMatchObject({
      kind: 'modular',
      business: 'restaurante',
    })
  })
})

describe('ayuda para elegir: llegada a los asistentes', () => {
  it('la página blanca empieza con la plantilla y el plan elegidos, ya en el paso de la marca', () => {
    const state = startFromNavigation(initialState(), { plan: 'premium', template: 'belleza' })
    expect(state.draft.name).toBe('Estudio Bella')
    expect(state.draft.plan).toBe('premium')
    expect(state.step).toBe(1)
  })

  it('desde la tabla de precios solo cambia el plan y respeta el avance guardado', () => {
    const saved = { ...initialState(), step: 3, reached: 3 }
    const state = startFromNavigation(saved, { plan: 'basica' })
    expect(state.step).toBe(3)
    expect(state.draft.plan).toBe('basica')
  })

  it('el plan modular abre en el paso de módulos con lo elegido', () => {
    const state = startPlanFromNavigation(initialPlan(), {
      preset: { business: 'taller', active: ['ai_agents', 'appointments'] },
    })
    expect(state.business).toBe('taller')
    expect(state.active).toEqual(['appointments', 'ai_agents'])
    expect(state.pack).toBe('medida')
    expect(state.step).toBe(2)
  })

  it('ignora datos de navegación raros', () => {
    const saved = initialPlan()
    expect(startPlanFromNavigation(saved, { preset: { active: 'x' } })).toBe(saved)
    expect(startPlanFromNavigation(saved, { preset: { business: 'otro', active: ['nada'] } })).toBe(
      saved,
    )
    expect(startFromNavigation(initialState(), { template: 'nave' }).step).toBe(0)
  })
})
