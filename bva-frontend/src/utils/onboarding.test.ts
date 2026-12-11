import { describe, expect, it } from 'vitest'
import { onboardingSteps, parseVisited } from './onboarding'
import type { PanelTab } from './tenantPanel'

const ownerTabs: PanelTab[] = ['inicio', 'marca', 'modulos', 'equipo', 'perfil']

describe('onboardingSteps', () => {
  it('marca solo el logo y los módulos según los datos', () => {
    const steps = onboardingSteps({ logoUrl: '/logo.png', modules: ['crm'], tabs: ownerTabs, visited: new Set() })
    expect(steps.filter((s) => s.done).map((s) => s.key)).toEqual(['marca', 'modulos'])
  })

  it('los pasos abiertos quedan hechos', () => {
    const steps = onboardingSteps({ logoUrl: null, modules: [], tabs: ownerTabs, visited: new Set(['equipo', 'sitio']) })
    expect(steps.filter((s) => s.done).map((s) => s.key)).toEqual(['equipo', 'sitio'])
  })

  it('oculta los pasos de pestañas que el rol no ve', () => {
    const steps = onboardingSteps({ logoUrl: null, modules: [], tabs: ['inicio', 'perfil'], visited: new Set() })
    expect(steps.map((s) => s.key)).toEqual(['perfil', 'sitio'])
  })
})

describe('parseVisited', () => {
  it('ignora claves desconocidas y vacíos', () => {
    expect([...parseVisited('marca,,otra,sitio')]).toEqual(['marca', 'sitio'])
    expect(parseVisited(null).size).toBe(0)
  })
})
