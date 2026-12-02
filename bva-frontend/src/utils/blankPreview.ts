/**
 * Estado de la vista previa de la página blanca: borrador, pasos y validación.
 * Todo es puro (sin React ni navegador) para poder probarlo y guardarlo en localStorage.
 */
import { blankPreview, type BusinessTemplate, type PreviewItem } from '../content/es'
import { PREVIEW_COVERS, PREVIEW_FONTS, PREVIEW_LIMITS, rubroImages } from '../config/blankPreview'
import { contrastRatio, parseHex } from './accentColor'
import { BLANK_PLAN_PRICES } from '../config/pricing'
import { blankQuote, formatColones, isBilling, type Billing } from './pricing'
import { blocks as blockText, clientSite, pricing } from '../content/es'
import {
  defaultBlocks,
  moveBlock,
  normalizeBlocks,
  sanitizeBlock,
  sanitizeContent,
  toggleBlock,
  visibleBlocks,
  type BlockContent,
  type BlockState,
} from './blocks'
import type { BlankBlockId, EditableBlockId } from '../config/blocks'

export type LogoShape = 'circle' | 'square'
export type Device = 'desktop' | 'mobile'
export type PublishState = 'idle' | 'publishing' | 'done'
export type StepId = (typeof blankPreview.steps)[number]['id']

export type Draft = {
  template: string
  name: string
  logoShape: LogoShape
  color: string
  font: string
  headline: string
  lead: string
  ctaLabel: string
  cover: string
  itemsTitle: string
  items: PreviewItem[]
  whatsapp: string
  hours: string
  address: string
  /** Plan de página blanca (basica, negocio, premium). */
  plan: string
  billing: Billing
  /** Estilo de diseño de la página (clasico, moderno, editorial). */
  layout: string
  /** Orden y visibilidad de las secciones (el plan decide cuáles están disponibles). */
  blocks: BlockState[]
  /** Textos propios de las secciones editables; lo que falta sale del rubro. */
  content: BlockContent
}

/** Campos de texto que se editan con un input (los demás tienen su propia acción). */
export type TextField = Exclude<
  keyof Draft,
  'items' | 'logoShape' | 'template' | 'plan' | 'billing' | 'blocks' | 'content'
>

export type PreviewState = {
  step: number
  /** Paso más avanzado al que llegó: puede volver a cualquiera de los anteriores. */
  reached: number
  draft: Draft
  device: Device
  publish: PublishState
  stage: number
  /** Se intentó avanzar con un error: se muestra el mensaje hasta que lo corrija. */
  blocked: boolean
}

export type PreviewAction =
  | { type: 'template'; id: string }
  | { type: 'field'; key: TextField; value: string }
  /** La foto propia de portada apareció o se quitó: con foto se usa; sin ella, vuelve el color. */
  | { type: 'coverPhoto'; present: boolean }
  | { type: 'shape'; value: LogoShape }
  | { type: 'plan'; id: string }
  | { type: 'billing'; value: Billing }
  | { type: 'item'; index: number; patch: Partial<PreviewItem> }
  | { type: 'addItem' }
  | { type: 'removeItem'; index: number }
  | { type: 'blockToggle'; id: BlankBlockId }
  | { type: 'blockMove'; id: BlankBlockId; dir: -1 | 1 }
  | { type: 'blockContent'; id: EditableBlockId; value: unknown }
  | { type: 'blockReset'; id: EditableBlockId }
  | { type: 'goTo'; step: number }
  | { type: 'next' }
  | { type: 'back' }
  | { type: 'device'; value: Device }
  | { type: 'publishStage'; stage: number }
  | { type: 'published' }
  | { type: 'editAgain' }
  | { type: 'reset' }

export const STEP_IDS = blankPreview.steps.map((step) => step.id) as StepId[]
export const LAST_STEP = STEP_IDS.length - 1

/** Zona de la página de ejemplo que cambia en cada paso (null = la página completa). */
export const STEP_ZONE: Readonly<Record<StepId, PreviewZoneId | null>> = Object.freeze({
  negocio: null,
  marca: 'header',
  colores: 'hero',
  textos: 'hero',
  servicios: 'items',
  secciones: null,
  contacto: 'contact',
  publicar: null,
})
export type PreviewZoneId = 'header' | 'hero' | 'items' | 'contact'

const TEMPLATES: readonly BusinessTemplate[] = blankPreview.templates
const FIELD_LIMITS: Partial<Record<TextField, number>> = {
  name: PREVIEW_LIMITS.nameLength,
  headline: PREVIEW_LIMITS.headlineLength,
  lead: PREVIEW_LIMITS.leadLength,
  ctaLabel: PREVIEW_LIMITS.ctaLength,
  itemsTitle: PREVIEW_LIMITS.itemLength,
  hours: PREVIEW_LIMITS.contactLength,
  address: PREVIEW_LIMITS.contactLength,
  whatsapp: 12,
}

/** Borrador a partir de una plantilla de negocio (la primera si el id no existe). */
export function draftFromTemplate(id: string): Draft {
  const t = TEMPLATES.find((template) => template.id === id) ?? TEMPLATES[0]
  return {
    template: t.id,
    name: t.name,
    logoShape: 'circle',
    color: t.color,
    font: t.font,
    headline: t.headline,
    lead: t.lead,
    ctaLabel: t.ctaLabel,
    cover: t.cover,
    itemsTitle: t.itemsTitle,
    items: t.items.map((item) => ({ ...item })),
    whatsapp: '',
    hours: t.hours,
    address: t.address,
    plan: DEFAULT_PLAN,
    billing: 'anual',
    layout: DEFAULT_LAYOUT,
    blocks: defaultBlocks(),
    content: {},
  }
}

const DEFAULT_PLAN = 'negocio'
const DEFAULT_LAYOUT = 'clasico'
/** Estilos de diseño disponibles para las páginas de los clientes. */
export const isLayout = (id: unknown): id is string =>
  typeof id === 'string' && clientSite.layouts.some((l) => l.id === id)
export const isBlankPlan = (id: unknown): id is string =>
  typeof id === 'string' && id in BLANK_PLAN_PRICES

export function initialState(): PreviewState {
  return {
    step: 0,
    reached: 0,
    draft: draftFromTemplate(TEMPLATES[0].id),
    device: 'desktop',
    publish: 'idle',
    stage: 0,
    blocked: false,
  }
}

export const onlyDigits = (value: string) => value.replace(/\D/g, '')

/** Mensaje de error del paso, o null si se puede avanzar. */
export function stepError(step: number, draft: Draft): string | null {
  const id = STEP_IDS[step]
  if (id === 'marca' && !draft.name.trim()) return blankPreview.errors.name
  if (id === 'textos' && !draft.headline.trim()) return blankPreview.errors.headline
  if (id === 'servicios' && draft.items.some((item) => !item.name.trim()))
    return blankPreview.errors.items
  if (id === 'contacto' && draft.whatsapp && onlyDigits(draft.whatsapp).length !== 8) {
    return blankPreview.errors.whatsapp
  }
  return null
}

const clampStep = (step: number) => Math.min(Math.max(step, 0), LAST_STEP)

/** Se puede ir a un paso ya visitado o a uno nuevo si todos los anteriores están completos. */
export const canReach = (step: number, state: Pick<PreviewState, 'reached' | 'draft'>): boolean =>
  step <= state.reached || STEP_IDS.slice(0, step).every((_, i) => !stepError(i, state.draft))

/** Paso que edita cada zona de la página de ejemplo (al tocarla, el asistente salta ahí). */
export const ZONE_STEP: Readonly<Record<PreviewZoneId, number>> = Object.freeze({
  header: STEP_IDS.indexOf('marca'),
  hero: STEP_IDS.indexOf('textos'),
  items: STEP_IDS.indexOf('servicios'),
  contact: STEP_IDS.indexOf('contacto'),
})

function editDraft(state: PreviewState, draft: Draft): PreviewState {
  return {
    ...state,
    draft,
    blocked: false,
    publish: state.publish === 'done' ? 'idle' : state.publish,
  }
}

export function previewReducer(state: PreviewState, action: PreviewAction): PreviewState {
  const { draft } = state
  switch (action.type) {
    case 'template':
      return editDraft(state, {
        ...draftFromTemplate(action.id),
        logoShape: draft.logoShape,
        whatsapp: draft.whatsapp,
        plan: draft.plan,
        billing: draft.billing,
        layout: draft.layout,
        // Se respeta qué secciones eligió; los textos de ejemplo pasan a ser los del rubro nuevo.
        blocks: draft.blocks,
      })
    case 'plan':
      return isBlankPlan(action.id) ? editDraft(state, { ...draft, plan: action.id }) : state
    case 'billing':
      return editDraft(state, { ...draft, billing: action.value })
    case 'coverPhoto':
      if (action.present) return draft.cover === 'propia' ? state : editDraft(state, { ...draft, cover: 'propia' })
      return draft.cover === 'propia' ? editDraft(state, { ...draft, cover: 'color' }) : state
    case 'field':
      return editDraft(state, {
        ...draft,
        [action.key]: action.value.slice(0, FIELD_LIMITS[action.key] ?? 80),
      })
    case 'shape':
      return editDraft(state, { ...draft, logoShape: action.value })
    case 'item': {
      const patch = {
        ...action.patch,
        ...(action.patch.name !== undefined && {
          name: action.patch.name.slice(0, PREVIEW_LIMITS.itemLength),
        }),
        ...(action.patch.price !== undefined && {
          price: action.patch.price.slice(0, PREVIEW_LIMITS.priceLength),
        }),
      }
      const items = draft.items.map((item, i) =>
        i === action.index ? { ...item, ...patch } : item,
      )
      return editDraft(state, { ...draft, items })
    }
    case 'addItem':
      if (draft.items.length >= PREVIEW_LIMITS.maxItems) return state
      return editDraft(state, { ...draft, items: [...draft.items, { name: '', price: '' }] })
    case 'removeItem':
      if (draft.items.length <= 1) return state
      return editDraft(state, { ...draft, items: draft.items.filter((_, i) => i !== action.index) })
    case 'blockToggle':
      return editDraft(state, { ...draft, blocks: toggleBlock(draft.blocks, action.id) })
    case 'blockMove':
      return editDraft(state, { ...draft, blocks: moveBlock(draft.blocks, action.id, action.dir) })
    case 'blockContent': {
      const clean = sanitizeBlock(action.id, action.value)
      return clean ? editDraft(state, { ...draft, content: { ...draft.content, [action.id]: clean } }) : state
    }
    case 'blockReset': {
      const rest = { ...draft.content }
      delete rest[action.id]
      return editDraft(state, { ...draft, content: rest })
    }
    case 'goTo': {
      const step = clampStep(action.step)
      return canReach(step, state)
        ? { ...state, step, reached: Math.max(state.reached, step), blocked: false }
        : state
    }
    case 'next': {
      if (state.step === LAST_STEP) return state
      if (stepError(state.step, draft)) return { ...state, blocked: true }
      const step = state.step + 1
      return { ...state, step, reached: Math.max(state.reached, step), blocked: false }
    }
    case 'back':
      return { ...state, step: clampStep(state.step - 1), blocked: false }
    case 'device':
      return { ...state, device: action.value }
    case 'publishStage':
      return { ...state, publish: 'publishing', stage: action.stage }
    case 'published':
      return { ...state, publish: 'done', stage: 0 }
    case 'editAgain':
      // Vuelve a la marca: los pasos ya vistos siguen disponibles en la barra de pasos.
      return { ...state, publish: 'idle', step: 1 }
    case 'reset':
      return initialState()
    default:
      return state
  }
}

/** Color del texto encima del color de marca: blanco o negro, el que se lea mejor. */
export function previewTheme(color: string) {
  const rgb = parseHex(color) ?? ([47, 91, 255] as [number, number, number])
  const onWhite = contrastRatio(rgb, [255, 255, 255]) >= contrastRatio(rgb, [10, 10, 11])
  return { accent: `rgb(${rgb.join(', ')})`, onAccent: onWhite ? '#ffffff' : '#0a0a0b' }
}

/** Iniciales para el logo de respaldo: "Café La Esquina" → "CL". */
export function initials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((w) => /[\p{L}\p{N}]/u.test(w))
  return (
    words
      .slice(0, 2)
      .map((w) => w.match(/[\p{L}\p{N}]/u)?.[0] ?? '')
      .join('')
      .toUpperCase() || 'B'
  )
}

/** Nombre a dirección web de ejemplo: "Café La Esquina" → "cafe-la-esquina". */
export function slugify(name: string): string {
  const slug = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  return slug || 'mi-negocio'
}

/** Enlace de WhatsApp (Costa Rica) con un saludo listo; null sin un número válido. */
export function whatsappLink(whatsapp: string, name: string): string | null {
  const digits = onlyDigits(whatsapp)
  if (digits.length !== 8) return null
  const text = encodeURIComponent(`Hola ${name.trim()}, vi su página y quiero más información.`)
  return `https://wa.me/506${digits}?text=${text}`
}

/** Imagen de portada: la ilustración del rubro, una foto general o null (degradado con el color). */
export const coverImage = (cover: string, template = ''): string | null =>
  cover === 'rubro' ? (rubroImages(template)?.cover ?? PREVIEW_COVERS.local) : (PREVIEW_COVERS[cover] ?? null)
export const fontFamily = (font: string): string => PREVIEW_FONTS[font] ?? PREVIEW_FONTS.moderna

/** Resumen en texto para el mensaje de contacto. */
export function draftSummary(draft: Draft): string {
  const s = blankPreview.publish.summary
  const template = TEMPLATES.find((t) => t.id === draft.template)?.label ?? draft.template
  const items = draft.items
    .map((item) => item.name.trim())
    .filter(Boolean)
    .join(', ')
  const digits = onlyDigits(draft.whatsapp)
  const plan = pricing.blankPlans.find((p) => p.id === draft.plan)?.name ?? draft.plan
  const quote = blankQuote(draft.plan, draft.billing)
  return [
    `${s.plan}: ${plan}`,
    `${s.billing}: ${pricing.billing[draft.billing]}`,
    `${s.price}: ${formatColones(quote.perMonth)} ${pricing.perMonth}`,
    `${s.business}: ${template}`,
    `${s.brand}: ${draft.name.trim()}`,
    `${s.color}: ${draft.color.toUpperCase()}`,
    `${s.items}: ${items || s.none}`,
    `${s.sections}: ${visibleBlocks(draft.blocks, draft.plan)
      .map((id) => blockText.items[id].name)
      .join(', ')}`,
    `${s.contact}: ${digits.length === 8 ? `+506 ${digits}` : s.none}`,
  ].join('\n')
}

/** Dirección de ejemplo: la Básica usa un subdominio de BVA; los demás planes, dominio propio. */
export const siteAddress = (name: string, plan: string): string =>
  plan === 'basica' ? `${slugify(name)}.bva.cr` : `${slugify(name)}.com`

/** Recupera un estado guardado; ante cualquier dato raro vuelve al inicio. */
export function restoreState(raw: string | null): PreviewState {
  const base = initialState()
  if (!raw) return base
  try {
    const saved = JSON.parse(raw) as Partial<PreviewState>
    const draft = saved.draft as Draft | undefined
    if (
      !draft ||
      typeof draft.name !== 'string' ||
      !Array.isArray(draft.items) ||
      draft.items.length === 0
    ) {
      return base
    }
    const clean: Draft = { ...base.draft }
    for (const key of Object.keys(clean) as (keyof Draft)[]) {
      if (key !== 'items' && typeof draft[key] === 'string')
        (clean as Record<string, unknown>)[key] = draft[key]
    }
    clean.logoShape = draft.logoShape === 'square' ? 'square' : 'circle'
    clean.plan = isBlankPlan(draft.plan) ? draft.plan : DEFAULT_PLAN
    clean.layout = isLayout(draft.layout) ? draft.layout : DEFAULT_LAYOUT
    clean.billing = isBilling(draft.billing) ? draft.billing : 'anual'
    // La foto propia vive solo en memoria: al volver, la portada usa el color de marca.
    if (clean.cover === 'propia') clean.cover = 'color'
    // Borradores de antes de los bloques no traen estos campos: se completan solos.
    clean.blocks = normalizeBlocks(draft.blocks)
    clean.content = sanitizeContent(draft.content)
    clean.items = draft.items
      .slice(0, PREVIEW_LIMITS.maxItems)
      .map((item) => ({ name: String(item?.name ?? ''), price: String(item?.price ?? '') }))
    const step = clampStep(Number(saved.step) || 0)
    const reached = Math.max(step, clampStep(Number(saved.reached) || 0))
    return {
      ...base,
      draft: clean,
      step,
      reached,
      device: saved.device === 'mobile' ? 'mobile' : 'desktop',
    }
  } catch {
    return base
  }
}

/**
 * Punto de partida al abrir el asistente desde otra página:
 * - desde la tabla de precios llega `plan`: se respeta el avance guardado y se elige ese plan;
 * - desde la ayuda para elegir llega también `template`: se empieza de nuevo con esa plantilla
 *   y ese plan, ya en el paso de la marca (el rubro ya se eligió).
 */
export function startFromNavigation(saved: PreviewState, navState: unknown): PreviewState {
  const nav = (navState ?? {}) as { plan?: unknown; template?: unknown }
  const plan = isBlankPlan(nav.plan) ? nav.plan : null
  const template = TEMPLATES.some((t) => t.id === nav.template) ? (nav.template as string) : null
  if (template) {
    const fresh = previewReducer(initialState(), { type: 'template', id: template })
    const withPlan = plan ? previewReducer(fresh, { type: 'plan', id: plan }) : fresh
    return previewReducer(withPlan, { type: 'next' })
  }
  return plan ? previewReducer(saved, { type: 'plan', id: plan }) : saved
}

/** Lo que se guarda: sin el estado de publicación (al volver se empieza sin publicar). */
export const serializeState = (state: PreviewState) =>
  JSON.stringify({
    step: state.step,
    reached: state.reached,
    draft: state.draft,
    device: state.device,
  })
