/**
 * Asistente «Construyamos su idea»: estado, pasos, validación, resumen y sugerencia del camino
 * más simple que la resuelve. Todo es puro (sin React ni navegador) para probarlo y guardarlo.
 */
import { customIdea, type IdeaOption } from '../content/es'

export type IdeaStepId = (typeof customIdea.steps)[number]['id']
export type IdeaPath = 'blanca' | 'modular' | 'medida'

export type IdeaState = {
  step: number
  reached: number
  blocked: boolean
  kinds: string[]
  problem: string
  today: string[]
  users: string[]
  size: string | null
  timeline: string | null
  budget: string | null
  business: string
}

/** Campos de una sola opción. */
export type IdeaSingle = 'size' | 'timeline' | 'budget'
/** Campos de varias opciones. */
export type IdeaMulti = 'kinds' | 'today' | 'users'

export type IdeaAction =
  | { type: 'toggle'; field: IdeaMulti; id: string }
  | { type: 'pick'; field: IdeaSingle; id: string }
  | { type: 'text'; field: 'problem' | 'business'; value: string }
  | { type: 'goTo'; step: number }
  | { type: 'next' }
  | { type: 'back' }
  | { type: 'reset' }

export const IDEA_STEP_IDS = customIdea.steps.map((s) => s.id) as IdeaStepId[]
export const IDEA_LAST_STEP = IDEA_STEP_IDS.length - 1
export const IDEA_LIMITS = Object.freeze({ problem: 1200, business: 80, minProblem: 15 })

/** «Aún no lo sé» excluye a las demás opciones (y al revés). */
const UNSURE = 'nose'

const OPTIONS: Record<IdeaMulti | IdeaSingle, readonly IdeaOption[]> = {
  kinds: customIdea.kinds,
  today: customIdea.today,
  users: customIdea.users,
  size: customIdea.sizes,
  timeline: customIdea.timelines,
  budget: customIdea.budgets,
}
const isOption = (field: IdeaMulti | IdeaSingle, id: unknown): id is string =>
  typeof id === 'string' && OPTIONS[field].some((o) => o.id === id)

export function initialIdea(): IdeaState {
  return {
    step: 0,
    reached: 0,
    blocked: false,
    kinds: [],
    problem: '',
    today: [],
    users: [],
    size: null,
    timeline: null,
    budget: null,
    business: '',
  }
}

/** Error del paso, o null si se puede avanzar. */
export function ideaStepError(step: number, s: IdeaState): string | null {
  switch (IDEA_STEP_IDS[step]) {
    case 'tipo':
      return s.kinds.length ? null : customIdea.errors.kinds
    case 'problema':
      return s.problem.trim().length >= IDEA_LIMITS.minProblem ? null : customIdea.errors.problem
    case 'personas':
      return s.users.length ? null : customIdea.errors.users
    case 'plan':
      return s.timeline && s.budget ? null : customIdea.errors.plan
    default:
      return null
  }
}

/** Se puede abrir un paso si todos los anteriores están completos. */
export function canReachIdea(step: number, s: IdeaState): boolean {
  for (let i = 0; i < step; i += 1) if (ideaStepError(i, s)) return false
  return true
}

function toggle(list: readonly string[], id: string): string[] {
  if (list.includes(id)) return list.filter((x) => x !== id)
  if (id === UNSURE) return [UNSURE]
  return [...list.filter((x) => x !== UNSURE), id]
}

const clampStep = (n: number) => Math.min(Math.max(n, 0), IDEA_LAST_STEP)

export function ideaReducer(state: IdeaState, action: IdeaAction): IdeaState {
  switch (action.type) {
    case 'toggle':
      if (!isOption(action.field, action.id)) return state
      return { ...state, blocked: false, [action.field]: toggle(state[action.field], action.id) }
    case 'pick':
      if (!isOption(action.field, action.id)) return state
      return { ...state, blocked: false, [action.field]: action.id }
    case 'text':
      return { ...state, blocked: false, [action.field]: action.value.slice(0, IDEA_LIMITS[action.field]) }
    case 'next': {
      if (ideaStepError(state.step, state)) return { ...state, blocked: true }
      const step = clampStep(state.step + 1)
      return { ...state, step, reached: Math.max(state.reached, step), blocked: false }
    }
    case 'back':
      return { ...state, step: clampStep(state.step - 1), blocked: false }
    case 'goTo': {
      const step = clampStep(action.step)
      return canReachIdea(step, state) ? { ...state, step, reached: Math.max(state.reached, step), blocked: false } : state
    }
    case 'reset':
      return initialIdea()
  }
}

/** Kinds que ya cubre un módulo de la página modular (citas, tienda, clientes, IA…). */
const MODULAR_KINDS = new Set(['ia', 'automatizar', 'plataforma'])
/** Kinds que piden algo propio. */
const CUSTOM_KINDS = new Set(['sistema', 'app', 'integrar'])

/**
 * Camino más simple que resuelve la idea. Solo presencia → página blanca; necesidades que ya
 * son módulos → modular; un sistema, app o integración, o un equipo grande → a la medida.
 */
export function suggestPath(s: IdeaState): IdeaPath | null {
  const kinds = s.kinds.filter((k) => k !== UNSURE)
  if (!kinds.length) return null
  if (kinds.some((k) => CUSTOM_KINDS.has(k)) || s.size === 'muchos' || s.size === 'masivo') return 'medida'
  if (kinds.some((k) => MODULAR_KINDS.has(k))) return 'modular'
  return 'blanca'
}

const labelsOf = (field: IdeaMulti | IdeaSingle, ids: readonly string[]) =>
  ids.map((id) => OPTIONS[field].find((o) => o.id === id)?.label).filter(Boolean).join(', ')

/** Líneas del resumen (para la hoja en vivo y el mensaje que se envía). */
export function ideaBrief(s: IdeaState): { label: string; value: string | null }[] {
  const { brief } = customIdea
  const plan = [s.timeline && labelsOf('timeline', [s.timeline]), s.budget && labelsOf('budget', [s.budget])].filter(Boolean).join(' · ')
  const users = [labelsOf('users', s.users), s.size && labelsOf('size', [s.size])].filter(Boolean).join(' · ')
  return [
    { label: brief.kinds, value: labelsOf('kinds', s.kinds) || null },
    { label: brief.problem, value: s.problem.trim() || null },
    { label: brief.today, value: labelsOf('today', s.today) || null },
    { label: brief.users, value: users || null },
    { label: brief.plan, value: plan || null },
  ]
}

/** Texto plano de la idea para el mensaje del formulario de contacto. */
export function ideaSummary(s: IdeaState): string {
  const lines = ideaBrief(s)
    .filter((line) => line.value)
    .map((line) => `• ${line.label}: ${line.value}`)
  if (s.business.trim()) lines.unshift(`• Negocio: ${s.business.trim()}`)
  return lines.join('\n')
}

/** Restaura lo guardado en el navegador; si no es válido, empieza de cero. */
export function restoreIdea(raw: string | null): IdeaState {
  if (!raw) return initialIdea()
  try {
    const v = JSON.parse(raw) as Partial<IdeaState>
    const base = initialIdea()
    const multi = (field: IdeaMulti) => (Array.isArray(v[field]) ? v[field].filter((id) => isOption(field, id)) : [])
    const single = (field: IdeaSingle) => (isOption(field, v[field]) ? v[field] : null)
    const restored: IdeaState = {
      ...base,
      kinds: multi('kinds'),
      today: multi('today'),
      users: multi('users'),
      size: single('size'),
      timeline: single('timeline'),
      budget: single('budget'),
      problem: typeof v.problem === 'string' ? v.problem.slice(0, IDEA_LIMITS.problem) : '',
      business: typeof v.business === 'string' ? v.business.slice(0, IDEA_LIMITS.business) : '',
    }
    const step = typeof v.step === 'number' ? clampStep(v.step) : 0
    const reachable = canReachIdea(step, restored) ? step : 0
    return { ...restored, step: reachable, reached: reachable }
  } catch {
    return initialIdea()
  }
}

export const serializeIdea = (s: IdeaState) => JSON.stringify({ ...s, blocked: false })
