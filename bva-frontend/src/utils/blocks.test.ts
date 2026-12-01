import { describe, expect, it } from 'vitest'
import { BLANK_BLOCK_IDS, BLOCKS, EDITABLE_BLOCK_IDS } from '../config/blocks'
import { blocks as text, clientSite } from '../content/es'
import {
  canMove,
  defaultBlocks,
  mergeExtras,
  moveBlock,
  normalizeBlocks,
  sanitizeBlock,
  sanitizeContent,
  toggleBlock,
  visibleBlocks,
} from './blocks'
import { draftFromTemplate, initialState, previewReducer, restoreState, serializeState } from './blankPreview'
import { extrasFor, sectionsFor, siteFromDraft } from './siteModel'

describe('registro de bloques', () => {
  it('cada bloque tiene texto, y cada editable su contenido de ejemplo en todos los rubros', () => {
    for (const id of BLANK_BLOCK_IDS) expect(text.items[id].name, id).toBeTruthy()
    for (const [rubro, extras] of Object.entries(clientSite.extras)) {
      for (const id of EDITABLE_BLOCK_IDS) expect(sanitizeBlock(id, extras[id]), `${rubro}:${id}`).not.toBeNull()
    }
  })

  it('la portada va primero y el contacto último, siempre visibles', () => {
    expect(BLOCKS.hero.fixed).toBe('first')
    expect(BLOCKS.contact.fixed).toBe('last')
    const mixed = normalizeBlocks([{ id: 'contact', on: false }, { id: 'faq', on: false }, { id: 'hero', on: false }, { id: 'x' }])
    expect(mixed[0]).toEqual({ id: 'hero', on: true })
    expect(mixed.at(-1)).toEqual({ id: 'contact', on: true })
    expect(mixed.find((b) => b.id === 'faq')?.on).toBe(false)
    expect(mixed).toHaveLength(BLANK_BLOCK_IDS.length)
  })
})

describe('bloques de la página', () => {
  it('el plan decide qué se puede ver (los de antes siguen igual)', () => {
    const all = defaultBlocks()
    expect(visibleBlocks(all, 'basica')).toEqual(['hero', 'items', 'contact'])
    expect(visibleBlocks(all, 'negocio')).toEqual(['hero', 'about', 'items', 'testimonials', 'contact'])
    expect(visibleBlocks(all, 'premium')).toHaveLength(8)
  })

  it('ocultar, mover y respetar los fijos', () => {
    let blocks = toggleBlock(defaultBlocks(), 'about')
    expect(visibleBlocks(blocks, 'premium')).not.toContain('about')
    expect(toggleBlock(blocks, 'hero')).toEqual(blocks)
    blocks = moveBlock(blocks, 'faq', -1)
    expect(blocks.map((b) => b.id).indexOf('faq')).toBeLessThan(blocks.map((b) => b.id).indexOf('testimonials'))
    expect(canMove(blocks, 'about', -1)).toBe(false) // no pasa a la portada
    expect(canMove(blocks, 'hero', 1)).toBe(false)
    expect(canMove(blocks, 'news', 1)).toBe(false) // no pasa al contacto
  })

  it('limpia el contenido: corta largos, quita campos ajenos y rechaza formas raras', () => {
    const long = 'x'.repeat(999)
    expect(sanitizeBlock('testimonials', [{ name: long, text: 'Muy bueno', hack: '<script>' }])).toEqual([
      { name: 'x'.repeat(40), text: 'Muy bueno' },
    ])
    expect(sanitizeBlock('testimonials', [])).toBeNull()
    expect(sanitizeBlock('about', 'texto')).toBeNull()
    expect(sanitizeContent({ about: { title: 'Hola', text: 'Somos', highlights: ['A', 3] }, otro: 1 })).toEqual({
      about: { title: 'Hola', text: 'Somos', highlights: ['A', ''] },
    })
  })

  it('el contenido propio reemplaza al del rubro solo en esa sección', () => {
    const extras = extrasFor('cafeteria')
    const merged = mergeExtras(extras, { faq: [{ q: '¿Abren domingo?', a: 'Sí' }] })
    expect(merged.faq).toEqual([{ q: '¿Abren domingo?', a: 'Sí' }])
    expect(merged.about).toEqual(extras.about)
  })
})

describe('asistente con bloques', () => {
  it('editar, ocultar y reordenar se ve en la página y se guarda', () => {
    const actions = [
      { type: 'plan', id: 'premium' },
      { type: 'blockToggle', id: 'news' },
      { type: 'blockMove', id: 'faq', dir: -1 },
      { type: 'blockContent', id: 'about', value: { title: 'Nuestra historia', text: 'Desde 1990', highlights: ['Café local'] } },
    ] as const
    const state = actions.reduce((s, a) => previewReducer(s, a), initialState())
    const site = siteFromDraft(state.draft)
    expect(sectionsFor(site)).not.toContain('news')
    expect(site.extras.about.title).toBe('Nuestra historia')
    const restored = restoreState(serializeState(state))
    expect(restored.draft.blocks).toEqual(state.draft.blocks)
    expect(restored.draft.content).toEqual(state.draft.content)
    const reset = previewReducer(state, { type: 'blockReset', id: 'about' })
    expect(siteFromDraft(reset.draft).extras.about.title).toBe(extrasFor('cafeteria').about.title)
  })

  it('un borrador de antes de los bloques se abre con todas las secciones', () => {
    const old = { ...draftFromTemplate('salud') } as Record<string, unknown>
    delete old.blocks
    delete old.content
    const restored = restoreState(JSON.stringify({ step: 2, reached: 2, draft: old }))
    expect(restored.draft.blocks).toEqual(defaultBlocks())
    expect(restored.draft.content).toEqual({})
  })

  it('cambiar de rubro conserva las secciones elegidas y usa los textos del rubro nuevo', () => {
    const edited = [
      { type: 'blockToggle', id: 'about' },
      { type: 'blockContent', id: 'faq', value: [{ q: 'P', a: 'R' }] },
      { type: 'template', id: 'taller' },
    ] as const
    const state = edited.reduce((s, a) => previewReducer(s, a), initialState())
    expect(state.draft.blocks.find((b) => b.id === 'about')?.on).toBe(false)
    expect(state.draft.content).toEqual({})
  })
})
