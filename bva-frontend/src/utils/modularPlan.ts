/**
 * Plan de la página modular: módulos activos, pasos, validación y mensualidad.
 * Todo es puro (sin React ni navegador) para poder probarlo y guardarlo en localStorage.
 */
import { modularPlan, type PlanModule } from '../content/es'
import { MODULE_PRICES, PLAN_BASE_PRICE } from '../config/modularPlan'

export type PlanStepId = (typeof modularPlan.steps)[number]['id']

export type PlanState = {
  step: number
  reached: number
  business: string | null
  /** Ids de los módulos activos, en el orden del catálogo. */
  active: string[]
  /** Último módulo encendido: el panel lo resalta un momento y se desplaza hasta él. */
  lastActivated: string | null
  blocked: boolean
}

export type PlanAction =
  | { type: 'business'; id: string }
  | { type: 'toggle'; id: string }
  | { type: 'clearHighlight' }
  | { type: 'goTo'; step: number }
  | { type: 'next' }
  | { type: 'back' }
  | { type: 'reset' }

export const PLAN_STEP_IDS = modularPlan.steps.map((s) => s.id) as PlanStepId[]
export const PLAN_LAST_STEP = PLAN_STEP_IDS.length - 1

const MODULES: readonly PlanModule[] = modularPlan.modules
const MODULE_IDS = MODULES.map((m) => m.id)

/** Deja solo ids conocidos, sin repetir y en el orden del catálogo. */
export const normalizeActive = (ids: readonly unknown[]): string[] =>
  MODULE_IDS.filter((id) => ids.includes(id))

export function initialPlan(): PlanState {
  return { step: 0, reached: 0, business: null, active: [], lastActivated: null, blocked: false }
}

export const suggestedFor = (business: string | null): readonly string[] =>
  modularPlan.businesses.find((b) => b.id === business)?.suggested ?? []

export const modulePrice = (id: string): number => MODULE_PRICES[id] ?? 0

/** Mensualidad: el sitio con panel (siempre) más cada módulo activo. */
export const monthlyTotal = (active: readonly string[]): number =>
  active.reduce((sum, id) => sum + modulePrice(id), PLAN_BASE_PRICE)

/** 19900 → "₡19 900" (mismo formato que el resto del sitio). */
export const formatColones = (amount: number): string =>
  `₡${Math.round(amount).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')}`

export function planStepError(step: number, state: Pick<PlanState, 'business' | 'active'>): string | null {
  const id = PLAN_STEP_IDS[step]
  if (id === 'negocio' && !state.business) return modularPlan.errors.business
  if (id === 'modulos' && state.active.length === 0) return modularPlan.errors.modules
  return null
}

const clampStep = (step: number) => Math.min(Math.max(step, 0), PLAN_LAST_STEP)

export function planReducer(state: PlanState, action: PlanAction): PlanState {
  switch (action.type) {
    case 'business': {
      if (!modularPlan.businesses.some((b) => b.id === action.id)) return state
      // Cambiar de rubro aplica sus sugerencias; con "otro" se conserva lo que ya eligió.
      const suggested = suggestedFor(action.id)
      const active = suggested.length ? normalizeActive(suggested) : state.active
      return { ...state, business: action.id, active, lastActivated: null, blocked: false }
    }
    case 'toggle': {
      if (!MODULE_IDS.includes(action.id)) return state
      const on = state.active.includes(action.id)
      const active = on ? state.active.filter((id) => id !== action.id) : normalizeActive([...state.active, action.id])
      return { ...state, active, lastActivated: on ? null : action.id, blocked: false }
    }
    case 'clearHighlight':
      return state.lastActivated ? { ...state, lastActivated: null } : state
    case 'goTo': {
      const step = clampStep(action.step)
      return step <= state.reached ? { ...state, step, blocked: false } : state
    }
    case 'next': {
      if (state.step === PLAN_LAST_STEP) return state
      if (planStepError(state.step, state)) return { ...state, blocked: true }
      const step = state.step + 1
      return { ...state, step, reached: Math.max(state.reached, step), blocked: false }
    }
    case 'back':
      return { ...state, step: clampStep(state.step - 1), blocked: false }
    case 'reset':
      return initialPlan()
    default:
      return state
  }
}

/** Resumen en texto para el mensaje de contacto. */
export function planSummary(state: Pick<PlanState, 'business' | 'active'>): string {
  const { lines } = modularPlan.summary
  const business = modularPlan.businesses.find((b) => b.id === state.business)?.label ?? '—'
  const names = MODULES.filter((m) => state.active.includes(m.id))
    .map((m) => `${m.name} (${formatColones(modulePrice(m.id))})`)
    .join(', ')
  return [
    `${lines.business}: ${business}`,
    `${lines.modules}: ${names || '—'}`,
    `${lines.total}: ${formatColones(monthlyTotal(state.active))} ${modularPlan.guide.perMonth}`,
  ].join('\n')
}

/** Recupera un plan guardado; ante cualquier dato raro vuelve al inicio. */
export function restorePlan(raw: string | null): PlanState {
  const base = initialPlan()
  if (!raw) return base
  try {
    const saved = JSON.parse(raw) as Partial<PlanState>
    const business = modularPlan.businesses.some((b) => b.id === saved.business) ? (saved.business as string) : null
    const active = Array.isArray(saved.active) ? normalizeActive(saved.active) : []
    const step = clampStep(Number(saved.step) || 0)
    const reached = Math.max(step, clampStep(Number(saved.reached) || 0))
    return { ...base, business, active, step: business ? step : 0, reached: business ? reached : 0 }
  } catch {
    return base
  }
}

export const serializePlan = (state: PlanState) =>
  JSON.stringify({ step: state.step, reached: state.reached, business: state.business, active: state.active })
