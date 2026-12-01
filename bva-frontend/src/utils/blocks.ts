/**
 * Bloques de la página blanca: orden, visibilidad según el plan, edición y contenido.
 * Funciones puras guiadas por el registro (config/blocks.ts): un bloque nuevo no toca este archivo.
 */
import {
  BLANK_BLOCK_IDS,
  BLANK_PLANS,
  BLOCKS,
  EDITABLE_BLOCK_IDS,
  type BlankBlockId,
  type BlankPlanId,
  type EditableBlockId,
} from '../config/blocks'
import type { SiteExtras } from '../content/es'

/** Estado de un bloque en la página: en qué lugar va y si se muestra. */
export type BlockState = { id: BlankBlockId; on: boolean }

/** Contenido propio de los bloques editables; lo que falta sale del rubro. */
export type BlockContent = Partial<Pick<SiteExtras, EditableBlockId>>

const isBlockId = (id: unknown): id is BlankBlockId => typeof id === 'string' && (BLANK_BLOCK_IDS as readonly string[]).includes(id)
export const isEditable = (id: BlankBlockId): id is EditableBlockId => (EDITABLE_BLOCK_IDS as readonly string[]).includes(id)

const planRank = (plan: string) => Math.max(BLANK_PLANS.indexOf(plan as BlankPlanId), 0)

/** El plan incluye el bloque. */
export const isAllowed = (id: BlankBlockId, plan: string) => planRank(plan) >= planRank(BLOCKS[id].minPlan)

/** Todos los bloques, en el orden del registro y encendidos (el plan decide cuáles se ven). */
export const defaultBlocks = (): BlockState[] => BLANK_BLOCK_IDS.map((id) => ({ id, on: true }))

/**
 * Orden válido a partir de lo guardado: ids conocidos y sin repetir, los que falten al final,
 * la portada primero, el contacto último y ambos siempre encendidos.
 */
export function normalizeBlocks(raw: unknown): BlockState[] {
  const seen = new Set<BlankBlockId>()
  const list: BlockState[] = []
  if (Array.isArray(raw)) {
    for (const item of raw) {
      const id = (item as { id?: unknown })?.id
      if (!isBlockId(id) || seen.has(id)) continue
      seen.add(id)
      list.push({ id, on: (item as { on?: unknown }).on !== false })
    }
  }
  for (const id of BLANK_BLOCK_IDS) if (!seen.has(id)) list.push({ id, on: true })
  const first = list.filter((b) => BLOCKS[b.id].fixed === 'first')
  const last = list.filter((b) => BLOCKS[b.id].fixed === 'last')
  const middle = list.filter((b) => !BLOCKS[b.id].fixed)
  return [...first, ...middle, ...last].map((b) => (BLOCKS[b.id].fixed ? { ...b, on: true } : b))
}

/** Bloques que se ven en la página: encendidos y dentro del plan, en su orden. */
export const visibleBlocks = (blocks: readonly BlockState[], plan: string): BlankBlockId[] =>
  blocks.filter((b) => b.on && isAllowed(b.id, plan)).map((b) => b.id)

/** Muestra u oculta un bloque (los fijos no se pueden ocultar). */
export const toggleBlock = (blocks: readonly BlockState[], id: BlankBlockId): BlockState[] =>
  BLOCKS[id].fixed ? [...blocks] : blocks.map((b) => (b.id === id ? { ...b, on: !b.on } : b))

/** Se puede mover el bloque hacia arriba (-1) o abajo (+1) sin pasar a un bloque fijo. */
export function canMove(blocks: readonly BlockState[], id: BlankBlockId, dir: -1 | 1): boolean {
  const i = blocks.findIndex((b) => b.id === id)
  const target = blocks[i + dir]
  return i >= 0 && !BLOCKS[id].fixed && Boolean(target) && !BLOCKS[target.id].fixed
}

export function moveBlock(blocks: readonly BlockState[], id: BlankBlockId, dir: -1 | 1): BlockState[] {
  if (!canMove(blocks, id, dir)) return [...blocks]
  const next = [...blocks]
  const i = next.findIndex((b) => b.id === id)
  ;[next[i], next[i + dir]] = [next[i + dir], next[i]]
  return next
}

const clip = (value: unknown, max: number) => (typeof value === 'string' ? value.slice(0, max) : '')

/** Limpia el contenido de un bloque según su editor; null si no tiene la forma esperada. */
export function sanitizeBlock(id: EditableBlockId, raw: unknown): BlockContent[EditableBlockId] | null {
  const editor = BLOCKS[id].editor
  if (editor.kind === 'record') {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
    const src = raw as Record<string, unknown>
    const out: Record<string, unknown> = {}
    for (const f of editor.fields) out[f.key] = clip(src[f.key], f.max)
    if (editor.strings) {
      const list = Array.isArray(src[editor.strings.key]) ? (src[editor.strings.key] as unknown[]) : []
      out[editor.strings.key] = list.slice(0, editor.strings.maxItems).map((s) => clip(s, editor.strings!.max))
    }
    return out as BlockContent[EditableBlockId]
  }
  if (!Array.isArray(raw)) return null
  if (editor.kind === 'strings') {
    const list = raw.slice(0, editor.maxItems).map((s) => clip(s, editor.max))
    return list.length >= editor.minItems ? (list as BlockContent[EditableBlockId]) : null
  }
  if (editor.kind === 'list') {
    const list = raw.slice(0, editor.maxItems).map((item) => {
      const src = (item ?? {}) as Record<string, unknown>
      return Object.fromEntries(editor.fields.map((f) => [f.key, clip(src[f.key], f.max)]))
    })
    return list.length >= editor.minItems ? (list as unknown as BlockContent[EditableBlockId]) : null
  }
  return null
}

/** Limpia todo el contenido guardado: solo bloques editables y con la forma correcta. */
export function sanitizeContent(raw: unknown): BlockContent {
  if (!raw || typeof raw !== 'object') return {}
  const out: BlockContent = {}
  for (const id of EDITABLE_BLOCK_IDS) {
    const clean = sanitizeBlock(id, (raw as Record<string, unknown>)[id])
    if (clean) (out as Record<string, unknown>)[id] = clean
  }
  return out
}

/** Contenido de la página: el del rubro, reemplazado por lo que la persona editó. */
export const mergeExtras = (extras: SiteExtras, content: BlockContent): SiteExtras => ({ ...extras, ...content })

/** Contenido actual de un bloque editable (propio o del rubro). */
export const blockValue = <K extends EditableBlockId>(id: K, extras: SiteExtras, content: BlockContent): SiteExtras[K] =>
  (content[id] ?? extras[id]) as SiteExtras[K]

/* Edición de listas sin mutar: las usa el editor genérico de bloques. */

/** Cambia un campo de un elemento (`key` null = la lista es de textos sueltos). */
export function editListItem<T>(list: readonly T[], index: number, key: string | null, value: string): T[] {
  return list.map((item, i) => {
    if (i !== index) return item
    return (key === null ? value : { ...(item as object), [key]: value }) as T
  })
}

export const removeListItem = <T>(list: readonly T[], index: number): T[] => list.filter((_, i) => i !== index)

/** Elemento vacío para agregar a la lista de un bloque. */
export function blankListItem(id: EditableBlockId): unknown {
  const editor = BLOCKS[id].editor
  if (editor.kind === 'list') return Object.fromEntries(editor.fields.map((f) => [f.key, '']))
  return ''
}

/** El plan más barato que muestra el bloque. */
export const minPlanFor = (id: BlankBlockId): BlankPlanId => BLOCKS[id].minPlan
