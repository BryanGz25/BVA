/**
 * Registro de bloques de la página blanca. Una página es una lista ordenada de bloques; cada
 * bloque declara aquí el plan desde el que está disponible, si va fijo arriba o abajo y cómo se
 * edita su contenido. Para agregar una sección nueva:
 *   1. sumarla aquí (y su texto en content/es.ts → blocks),
 *   2. agregar su contenido de ejemplo por rubro (clientSite.extras),
 *   3. registrar su componente en components/clientSite/sectionRegistry.tsx.
 * El asistente, la vista previa, la galería y el panel la toman solos.
 */

/** Bloques de la página blanca, en su orden de partida. */
export const BLANK_BLOCK_IDS = ['hero', 'about', 'items', 'gallery', 'testimonials', 'faq', 'news', 'contact'] as const
export type BlankBlockId = (typeof BLANK_BLOCK_IDS)[number]

/** Bloques cuyo contenido se edita en el paso «Secciones» (los demás tienen su propio paso). */
export const EDITABLE_BLOCK_IDS = ['about', 'gallery', 'testimonials', 'faq', 'news'] as const
export type EditableBlockId = (typeof EDITABLE_BLOCK_IDS)[number]

export const BLANK_PLANS = ['basica', 'negocio', 'premium'] as const
export type BlankPlanId = (typeof BLANK_PLANS)[number]

/** Un campo de texto de un bloque. `key` es la propiedad del contenido. */
export type TextFieldDef = { key: string; max: number; multiline?: boolean }

/**
 * Cómo se edita un bloque:
 * - `step`: tiene su propio paso del asistente (portada, productos, contacto);
 * - `record`: campos sueltos y, opcional, una lista de frases (p. ej. «Nosotros»);
 * - `list`: una lista de elementos con los mismos campos (opiniones, preguntas, novedades);
 * - `strings`: una lista de frases (leyendas de la galería).
 */
export type BlockEditor =
  | { kind: 'step'; step: 'textos' | 'servicios' | 'contacto' }
  | { kind: 'record'; fields: readonly TextFieldDef[]; strings?: { key: string; max: number; maxItems: number } }
  | { kind: 'list'; fields: readonly TextFieldDef[]; minItems: number; maxItems: number }
  | { kind: 'strings'; max: number; minItems: number; maxItems: number }

export type BlockDef = {
  id: BlankBlockId
  /** Plan más barato que lo incluye. */
  minPlan: BlankPlanId
  /** Los fijos siempre se muestran y no se mueven: la portada arriba y el contacto abajo. */
  fixed?: 'first' | 'last'
  editor: BlockEditor
}

export const BLOCKS: Readonly<Record<BlankBlockId, BlockDef>> = Object.freeze({
  hero: { id: 'hero', minPlan: 'basica', fixed: 'first', editor: { kind: 'step', step: 'textos' } },
  about: {
    id: 'about',
    minPlan: 'negocio',
    editor: {
      kind: 'record',
      fields: [
        { key: 'title', max: 60 },
        { key: 'text', max: 400, multiline: true },
      ],
      strings: { key: 'highlights', max: 60, maxItems: 4 },
    },
  },
  items: { id: 'items', minPlan: 'basica', editor: { kind: 'step', step: 'servicios' } },
  gallery: { id: 'gallery', minPlan: 'premium', editor: { kind: 'strings', max: 50, minItems: 1, maxItems: 6 } },
  testimonials: {
    id: 'testimonials',
    minPlan: 'negocio',
    editor: {
      kind: 'list',
      fields: [
        { key: 'name', max: 40 },
        { key: 'text', max: 220, multiline: true },
      ],
      minItems: 1,
      maxItems: 6,
    },
  },
  faq: {
    id: 'faq',
    minPlan: 'premium',
    editor: {
      kind: 'list',
      fields: [
        { key: 'q', max: 120 },
        { key: 'a', max: 300, multiline: true },
      ],
      minItems: 1,
      maxItems: 8,
    },
  },
  news: {
    id: 'news',
    minPlan: 'premium',
    editor: {
      kind: 'list',
      fields: [
        { key: 'title', max: 80 },
        { key: 'date', max: 30 },
        { key: 'text', max: 240, multiline: true },
      ],
      minItems: 1,
      maxItems: 4,
    },
  },
  contact: { id: 'contact', minPlan: 'basica', fixed: 'last', editor: { kind: 'step', step: 'contacto' } },
})
