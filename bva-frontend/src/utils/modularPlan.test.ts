import { describe, expect, it } from 'vitest'
import { modularPlan } from '../content/es'
import {
  MAX_DEMO_USES,
  PLAN_LAST_STEP,
  demoRows,
  formatMetric,
  initialPlan,
  packModules,
  planReducer,
  planSummary,
  restorePlan,
  serializePlan,
  type PlanAction,
  type PlanState,
} from './modularPlan'

const run = (actions: PlanAction[], from: PlanState = initialPlan()) =>
  actions.reduce(planReducer, from)
const ALL = modularPlan.modules.map((m) => m.id)

describe('plan modular: rubros y plantillas', () => {
  it('el rubro aplica la plantilla Crecimiento con sus sugerencias, en orden del catálogo', () => {
    const state = run([{ type: 'business', id: 'belleza' }])
    expect(state.pack).toBe('crecimiento')
    expect(state.active).toEqual(['crm', 'appointments', 'campaigns'])
  })

  it('cada plantilla enciende sus módulos', () => {
    expect(packModules('arranque', 'taller', [])).toEqual(['crm', 'appointments'])
    expect(packModules('total', 'taller', [])).toEqual(ALL)
    expect(packModules('medida', 'taller', ['commerce'])).toEqual(['commerce'])
    expect(packModules('crecimiento', 'otro', []).length).toBeGreaterThan(0)
  })

  it('al cambiar un módulo a mano, la plantilla pasa a "A su medida"', () => {
    const state = run([
      { type: 'business', id: 'taller' },
      { type: 'toggle', id: 'ai_agents' },
    ])
    expect(state.pack).toBe('medida')
    expect(state.lastActivated).toBe('ai_agents')
  })

  it('ignora rubros, plantillas y módulos que no existen', () => {
    const state = run([
      { type: 'business', id: 'x' },
      { type: 'toggle', id: 'y' },
    ])
    expect(state).toEqual(initialPlan())
  })
})

describe('plan modular: pasos y marca', () => {
  it('no avanza sin rubro ni sin módulos', () => {
    expect(run([{ type: 'next' }]).blocked).toBe(true)
    const noModules = run([
      { type: 'business', id: 'otro' },
      { type: 'pack', id: 'medida' },
      { type: 'toggle', id: 'crm' },
      { type: 'toggle', id: 'appointments' },
      { type: 'toggle', id: 'campaigns' },
      { type: 'next' },
      { type: 'next' },
      { type: 'next' },
    ])
    expect(noModules.active).toEqual([])
    expect(noModules.step).toBe(2)
    expect(noModules.blocked).toBe(true)
  })

  it('acepta solo colores válidos y recorta el nombre', () => {
    const state = run([
      { type: 'color', value: '#E4572E' },
      { type: 'color', value: 'rojo' },
      { type: 'brandName', value: 'x'.repeat(90) },
    ])
    expect(state.color).toBe('#e4572e')
    expect(state.brandName).toHaveLength(40)
  })

  it('el resumen lleva marca, plantilla, módulos, forma de pago y mensualidad', () => {
    const summary = planSummary(
      run([
        { type: 'business', id: 'profesional' },
        { type: 'brandName', value: 'Solís & Asociados' },
      ]),
    )
    expect(summary).toContain('Solís & Asociados')
    expect(summary).toContain('Crecimiento')
    expect(summary).toContain('Citas y agenda')
    expect(summary).toContain('Anual')
    expect(summary).toMatch(/Mensualidad estimada: ₡/)
  })

  it('guarda y recupera el plan, y descarta datos dañados', () => {
    const state = run([
      { type: 'business', id: 'tienda' },
      { type: 'panelStyle', value: 'oscuro' },
      { type: 'billing', value: 'mensual' },
    ])
    const restored = restorePlan(
      serializePlan({ ...state, step: PLAN_LAST_STEP, reached: PLAN_LAST_STEP }),
    )
    expect(restored.active).toEqual(state.active)
    expect(restored.panelStyle).toBe('oscuro')
    expect(restored.billing).toBe('mensual')
    expect(restored.step).toBe(PLAN_LAST_STEP)
    expect(restorePlan('{malo')).toEqual(initialPlan())
    expect(
      restorePlan(JSON.stringify({ business: 'otro', active: ['commerce', 'falso', 'commerce'] }))
        .active,
    ).toEqual(['commerce'])
  })
})

describe('plan modular: probar módulos', () => {
  const comercio = modularPlan.modules.find((m) => m.id === 'commerce')!

  it('cada uso mueve la cifra y agrega un movimiento arriba', () => {
    expect(formatMetric(comercio.metric, 0, comercio.action.delta)).toBe('9')
    expect(formatMetric(comercio.metric, 2, comercio.action.delta)).toBe('11')
    expect(formatMetric({ label: '', value: 184000, format: 'colones' }, 2, 9800)).toBe('₡203 600')
    const rows = demoRows(comercio.action, comercio.sample, 2)
    expect(rows).toHaveLength(3)
    expect(rows[0]).toContain('Pedido 1045')
  })

  it('los porcentajes y números grandes tienen su formato', () => {
    expect(formatMetric({ label: '', value: 18, format: 'porcentaje' }, 1, 1)).toBe('+19 %')
    expect(formatMetric({ label: '', value: 1284 }, 0, 1)).toBe('1 284')
    expect(MAX_DEMO_USES).toBeGreaterThan(0)
  })
})
