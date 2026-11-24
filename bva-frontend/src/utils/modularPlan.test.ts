import { describe, expect, it } from 'vitest'
import { MODULE_PRICES, PLAN_BASE_PRICE } from '../config/modularPlan'
import { modularPlan } from '../content/es'
import {
  PLAN_LAST_STEP,
  formatColones,
  initialPlan,
  monthlyTotal,
  planReducer,
  planSummary,
  restorePlan,
  serializePlan,
  type PlanAction,
  type PlanState,
} from './modularPlan'

const run = (actions: PlanAction[], from: PlanState = initialPlan()) => actions.reduce(planReducer, from)

describe('plan modular: mensualidad', () => {
  it('cada módulo del catálogo tiene precio', () => {
    for (const m of modularPlan.modules) expect(MODULE_PRICES[m.id]).toBeGreaterThan(0)
  })

  it('sin módulos se paga solo el sitio con panel; cada módulo suma su precio', () => {
    expect(monthlyTotal([])).toBe(PLAN_BASE_PRICE)
    expect(monthlyTotal(['citas', 'pagos'])).toBe(PLAN_BASE_PRICE + MODULE_PRICES.citas + MODULE_PRICES.pagos)
  })

  it('apagar un módulo lo quita de la mensualidad', () => {
    const on = run([{ type: 'business', id: 'otro' }, { type: 'toggle', id: 'inventario' }])
    const off = run([{ type: 'toggle', id: 'inventario' }], on)
    expect(monthlyTotal(on.active) - monthlyTotal(off.active)).toBe(MODULE_PRICES.inventario)
  })

  it('da formato de colones con espacio de miles', () => {
    expect(formatColones(19900)).toBe('₡19 900')
    expect(formatColones(1234567)).toBe('₡1 234 567')
  })
})

describe('plan modular: asistente', () => {
  it('el rubro activa sus módulos sugeridos, en el orden del catálogo', () => {
    const state = run([{ type: 'business', id: 'belleza' }])
    expect(state.active).toEqual(['citas', 'clientes', 'pagos', 'atencion'])
  })

  it('"Otro" conserva lo que ya estaba activo', () => {
    const state = run([{ type: 'business', id: 'taller' }, { type: 'business', id: 'otro' }])
    expect(state.active).toEqual(['citas', 'clientes', 'inventario', 'facturacion'])
  })

  it('no avanza sin rubro ni sin módulos', () => {
    expect(run([{ type: 'next' }]).blocked).toBe(true)
    const noModules = run([{ type: 'business', id: 'otro' }, { type: 'next' }, { type: 'next' }])
    expect(noModules.step).toBe(1)
    expect(noModules.blocked).toBe(true)
  })

  it('marca el último módulo encendido y lo limpia al apagarlo', () => {
    const on = run([{ type: 'business', id: 'otro' }, { type: 'toggle', id: 'redes' }])
    expect(on.lastActivated).toBe('redes')
    expect(run([{ type: 'toggle', id: 'redes' }], on).lastActivated).toBeNull()
    expect(run([{ type: 'clearHighlight' }], on).lastActivated).toBeNull()
  })

  it('ignora módulos y rubros que no existen', () => {
    const state = run([{ type: 'business', id: 'nave-espacial' }, { type: 'toggle', id: 'teletransporte' }])
    expect(state).toEqual(initialPlan())
  })

  it('el resumen lleva rubro, módulos con precio y total', () => {
    const summary = planSummary(run([{ type: 'business', id: 'profesional' }]))
    expect(summary).toContain('Servicios profesionales')
    expect(summary).toContain(`Reportes (${formatColones(MODULE_PRICES.reportes)})`)
    expect(summary).toContain(formatColones(monthlyTotal(['citas', 'clientes', 'facturacion', 'reportes'])))
  })

  it('guarda y recupera el plan, y descarta datos dañados', () => {
    const state = run([{ type: 'business', id: 'tienda' }, { type: 'next' }, { type: 'next' }])
    const restored = restorePlan(serializePlan(state))
    expect(restored.step).toBe(PLAN_LAST_STEP)
    expect(restored.active).toEqual(state.active)
    expect(restorePlan('{malo')).toEqual(initialPlan())
    expect(restorePlan(JSON.stringify({ business: 'x', step: 2 })).step).toBe(0)
    expect(restorePlan(JSON.stringify({ business: 'otro', active: ['pagos', 'falso', 'pagos'] })).active).toEqual(['pagos'])
  })
})
