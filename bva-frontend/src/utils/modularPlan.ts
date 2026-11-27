/**
 * Plan de la página modular: rubro, plantilla, módulos activos, marca, forma de pago y pasos.
 * Todo es puro (sin React ni navegador) para poder probarlo y guardarlo en localStorage.
 * Los precios se calculan en utils/pricing.ts.
 */
import { modularPlan, pricing, type PlanModule, type PlanPack } from '../content/es'
import { formatColones, isBilling, modularQuote, type Billing } from './pricing'

export type PlanStepId = (typeof modularPlan.steps)[number]['id']
export type PackId = PlanPack['id']
export type PanelStyle = 'oscuro' | 'claro'

export type PlanState = {
  step: number
  reached: number
  business: string | null
  pack: PackId | null
  /** Ids de los módulos activos, en el orden del catálogo. */
  active: string[]
  /** Último módulo encendido: el panel lo resalta un momento y se desplaza hasta él. */
  lastActivated: string | null
  blocked: boolean
  billing: Billing
  brandName: string
  color: string
  panelStyle: PanelStyle
}

export type PlanAction =
  | { type: 'business'; id: string }
  | { type: 'pack'; id: PackId }
  | { type: 'toggle'; id: string }
  | { type: 'clearHighlight' }
  | { type: 'billing'; value: Billing }
  | { type: 'brandName'; value: string }
  | { type: 'color'; value: string }
  | { type: 'panelStyle'; value: PanelStyle }
  | { type: 'goTo'; step: number }
  | { type: 'next' }
  | { type: 'back' }
  | { type: 'reset' }

export const PLAN_STEP_IDS = modularPlan.steps.map((s) => s.id) as PlanStepId[]
export const PLAN_LAST_STEP = PLAN_STEP_IDS.length - 1

const MODULES: readonly PlanModule[] = modularPlan.modules
export const MODULE_IDS = MODULES.map((m) => m.id)
const PACK_IDS = modularPlan.packs.map((p) => p.id) as PackId[]
/** Sin rubro o con "otro": módulos de partida razonables para cualquier negocio. */
const GENERIC_SUGGESTED = ['crm', 'appointments', 'campaigns']
const DEFAULT_COLOR = '#2f5bff'
const NAME_LIMIT = 40

/** Deja solo ids conocidos, sin repetir y en el orden del catálogo. */
export const normalizeActive = (ids: readonly unknown[]): string[] =>
  MODULE_IDS.filter((id) => ids.includes(id))

export function initialPlan(): PlanState {
  return {
    step: 0,
    reached: 0,
    business: null,
    pack: null,
    active: [],
    lastActivated: null,
    blocked: false,
    billing: 'anual',
    brandName: '',
    color: DEFAULT_COLOR,
    panelStyle: 'claro',
  }
}

export const suggestedFor = (business: string | null): readonly string[] =>
  modularPlan.businesses.find((b) => b.id === business)?.suggested ?? []

/** Módulos que enciende cada plantilla para un rubro. "A su medida" conserva los actuales. */
export function packModules(
  pack: PackId,
  business: string | null,
  current: readonly string[],
): string[] {
  const suggested = suggestedFor(business).length ? suggestedFor(business) : GENERIC_SUGGESTED
  if (pack === 'arranque') return normalizeActive(suggested.slice(0, 2))
  if (pack === 'crecimiento') return normalizeActive(suggested)
  if (pack === 'total') return [...MODULE_IDS]
  return normalizeActive(current)
}

export function planStepError(
  step: number,
  state: Pick<PlanState, 'business' | 'pack' | 'active'>,
): string | null {
  const id = PLAN_STEP_IDS[step]
  if (id === 'negocio' && !state.business) return modularPlan.errors.business
  if (id === 'plantilla' && !state.pack) return modularPlan.errors.pack
  if (id === 'modulos' && state.active.length === 0) return modularPlan.errors.modules
  return null
}

const clampStep = (step: number) => Math.min(Math.max(step, 0), PLAN_LAST_STEP)

/** Se puede ir a un paso ya visitado o a uno nuevo si todos los anteriores están completos. */
export const canReachPlan = (
  step: number,
  state: Pick<PlanState, 'reached' | 'business' | 'pack' | 'active'>,
): boolean =>
  step <= state.reached || PLAN_STEP_IDS.slice(0, step).every((_, i) => !planStepError(i, state))

export const PLAN_STEP_INDEX = Object.freeze({
  modulos: PLAN_STEP_IDS.indexOf('modulos'),
  plan: PLAN_STEP_IDS.indexOf('plan'),
})
const sameModules = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((id, i) => id === b[i])

function stepReducer(state: PlanState, action: PlanAction): PlanState {
  switch (action.type) {
    case 'goTo': {
      const step = clampStep(action.step)
      return canReachPlan(step, state)
        ? { ...state, step, reached: Math.max(state.reached, step), blocked: false }
        : state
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

export function planReducer(state: PlanState, action: PlanAction): PlanState {
  switch (action.type) {
    case 'business': {
      if (!modularPlan.businesses.some((b) => b.id === action.id)) return state
      // Cambiar de rubro aplica la plantilla "Crecimiento" con sus sugerencias.
      const active = packModules('crecimiento', action.id, state.active)
      return {
        ...state,
        business: action.id,
        pack: 'crecimiento',
        active,
        lastActivated: null,
        blocked: false,
      }
    }
    case 'pack': {
      if (!PACK_IDS.includes(action.id)) return state
      return {
        ...state,
        pack: action.id,
        active: packModules(action.id, state.business, state.active),
        lastActivated: null,
        blocked: false,
      }
    }
    case 'toggle': {
      if (!MODULE_IDS.includes(action.id)) return state
      const on = state.active.includes(action.id)
      const active = on
        ? state.active.filter((id) => id !== action.id)
        : normalizeActive([...state.active, action.id])
      // Si ya no coincide con la plantilla elegida, el plan pasa a ser "a su medida".
      const pack =
        state.pack && sameModules(packModules(state.pack, state.business, active), active)
          ? state.pack
          : 'medida'
      return { ...state, active, pack, lastActivated: on ? null : action.id, blocked: false }
    }
    case 'clearHighlight':
      return state.lastActivated ? { ...state, lastActivated: null } : state
    case 'billing':
      return { ...state, billing: action.value }
    case 'brandName':
      return { ...state, brandName: action.value.slice(0, NAME_LIMIT) }
    case 'color':
      return /^#[0-9a-f]{6}$/i.test(action.value)
        ? { ...state, color: action.value.toLowerCase() }
        : state
    case 'panelStyle':
      return { ...state, panelStyle: action.value === 'oscuro' ? 'oscuro' : 'claro' }
    default:
      return stepReducer(state, action)
  }
}

/** Colores del panel de ejemplo según el estilo elegido (variables CSS --panel-*). */
export function panelPalette(style: PanelStyle): Record<string, string> {
  const dark = style === 'oscuro'
  return {
    '--panel-bg': dark ? '#111113' : '#f4f4f5',
    '--panel-card': dark ? '#18181b' : '#ffffff',
    '--panel-line': dark ? '#27272a' : '#e4e4e7',
    '--panel-text': dark ? '#fafafa' : '#0a0a0b',
    '--panel-muted': dark ? '#a1a1aa' : '#52525b',
    '--panel-side': dark ? '#0a0a0b' : '#ffffff',
    '--panel-side-text': dark ? '#ffffff' : '#0a0a0b',
    '--panel-side-muted': dark ? '#a1a1aa' : '#52525b',
  }
}

/** Máximo de veces que se puede probar un módulo (la lista de movimientos no crece sin fin). */
export const MAX_DEMO_USES = 5

/** Cifra de un módulo después de probarlo `uses` veces: 1284 → "1 288", colones o porcentaje. */
export function formatMetric(metric: PlanModule['metric'], uses: number, delta: number): string {
  const value = metric.value + uses * delta
  if (metric.format === 'colones') return formatColones(value)
  if (metric.format === 'porcentaje') return `+${value} %`
  return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
}

/** Movimientos que se ven en la tarjeta: los generados al probarla primero, y luego los de ejemplo. */
export function demoRows(
  action: PlanModule['action'],
  sample: readonly string[],
  uses: number,
): string[] {
  const made = Array.from({ length: uses }, (_, i) => action.row(uses - i))
  return [...made, ...sample].slice(0, 3)
}

/** Nombre que se muestra en el panel: el que escribió o, si no, su rubro. */
export const displayName = (state: Pick<PlanState, 'brandName' | 'business'>): string =>
  state.brandName.trim() ||
  modularPlan.businesses.find((b) => b.id === state.business)?.label ||
  modularPlan.panel.business

/** Resumen en texto para el mensaje de contacto. */
export function planSummary(state: PlanState): string {
  const { lines } = modularPlan.summary
  const quote = modularQuote(state.active, state.billing)
  const business = modularPlan.businesses.find((b) => b.id === state.business)?.label ?? '—'
  const pack = modularPlan.packs.find((p) => p.id === state.pack)?.name ?? '—'
  const names = MODULES.filter((m) => state.active.includes(m.id))
    .map((m) => m.name)
    .join(', ')
  const yearly = quote.yearlyCharge
    ? ` (${pricing.billedYearly(formatColones(quote.yearlyCharge))})`
    : ''
  return [
    `${lines.business}: ${business}`,
    `${lines.brand}: ${displayName(state)}`,
    `${lines.pack}: ${pack}`,
    `${lines.modules}: ${names || '—'}`,
    `${lines.billing}: ${pricing.billing[state.billing]}`,
    `${lines.total}: ${formatColones(quote.perMonth)} ${pricing.perMonth}${yearly}`,
  ].join('\n')
}

/**
 * Punto de partida al venir desde la ayuda para elegir (`preset` con rubro y módulos): empieza de
 * nuevo con eso, marca la plantilla que coincida (o "A su medida") y abre el paso de módulos para
 * que vea y ajuste lo que se le activó. Sin `preset`, sigue con el plan guardado.
 */
export function startPlanFromNavigation(saved: PlanState, navState: unknown): PlanState {
  const preset = (navState as { preset?: { business?: unknown; active?: unknown } } | null)?.preset
  if (!preset || !Array.isArray(preset.active)) return saved
  const withBusiness = planReducer(initialPlan(), {
    type: 'business',
    id: String(preset.business ?? 'otro'),
  })
  if (!withBusiness.business) return saved
  const active = normalizeActive(preset.active)
  if (active.length === 0) return saved
  const pack =
    PACK_IDS.find(
      (p) => p !== 'medida' && sameModules(packModules(p, withBusiness.business, active), active),
    ) ?? 'medida'
  const step = PLAN_STEP_IDS.indexOf('modulos')
  return { ...withBusiness, active, pack, step, reached: step }
}

/** Recupera un plan guardado; ante cualquier dato raro vuelve al inicio. */
export function restorePlan(raw: string | null): PlanState {
  const base = initialPlan()
  if (!raw) return base
  try {
    const saved = JSON.parse(raw) as Partial<PlanState>
    const business = modularPlan.businesses.some((b) => b.id === saved.business)
      ? (saved.business as string)
      : null
    if (!business) return base
    const pack = PACK_IDS.includes(saved.pack as PackId) ? (saved.pack as PackId) : 'medida'
    const step = clampStep(Number(saved.step) || 0)
    const reached = Math.max(step, clampStep(Number(saved.reached) || 0))
    const restored: PlanState = {
      ...base,
      business,
      pack,
      active: Array.isArray(saved.active) ? normalizeActive(saved.active) : [],
      step,
      reached,
      billing: isBilling(saved.billing) ? saved.billing : base.billing,
      brandName: typeof saved.brandName === 'string' ? saved.brandName.slice(0, NAME_LIMIT) : '',
      panelStyle: saved.panelStyle === 'oscuro' ? 'oscuro' : 'claro',
    }
    return typeof saved.color === 'string'
      ? planReducer(restored, { type: 'color', value: saved.color })
      : restored
  } catch {
    return base
  }
}

export const serializePlan = (state: PlanState) =>
  JSON.stringify({
    step: state.step,
    reached: state.reached,
    business: state.business,
    pack: state.pack,
    active: state.active,
    billing: state.billing,
    brandName: state.brandName,
    color: state.color,
    panelStyle: state.panelStyle,
  })
