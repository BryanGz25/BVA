import { describe, expect, it } from 'vitest'
import {
  LAST_STEP,
  STEP_IDS,
  draftFromTemplate,
  draftSummary,
  initialState,
  initials,
  previewReducer,
  previewTheme,
  restoreState,
  serializeState,
  slugify,
  stepError,
  whatsappLink,
  type PreviewAction,
  type PreviewState,
} from './blankPreview'

const run = (actions: PreviewAction[], from: PreviewState = initialState()) =>
  actions.reduce(previewReducer, from)

describe('vista previa de la página blanca: pasos', () => {
  it('avanza paso a paso y recuerda el paso más lejano', () => {
    const state = run([{ type: 'next' }, { type: 'next' }, { type: 'back' }])
    expect(state.step).toBe(1)
    expect(state.reached).toBe(2)
  })

  it('no deja avanzar sin nombre y marca el error hasta que se corrige', () => {
    const blocked = run([
      { type: 'next' },
      { type: 'field', key: 'name', value: '   ' },
      { type: 'next' },
    ])
    expect(blocked.step).toBe(1)
    expect(blocked.blocked).toBe(true)
    const fixed = run([{ type: 'field', key: 'name', value: 'Mi Pulpería' }], blocked)
    expect(fixed.blocked).toBe(false)
    expect(run([{ type: 'next' }], fixed).step).toBe(2)
  })

  it('salta a cualquier paso si los anteriores están completos, y no si falta algo', () => {
    expect(run([{ type: 'goTo', step: 4 }]).step).toBe(4)
    const sinNombre = run([
      { type: 'field', key: 'name', value: '' },
      { type: 'goTo', step: 4 },
    ])
    expect(sinNombre.step).toBe(0)
    const visited = run([
      { type: 'next' },
      { type: 'next' },
      { type: 'goTo', step: 0 },
      { type: 'goTo', step: 2 },
    ])
    expect(visited.step).toBe(2)
  })

  it('no pasa del último paso', () => {
    const atEnd = { ...initialState(), step: LAST_STEP, reached: LAST_STEP }
    expect(run([{ type: 'next' }], atEnd).step).toBe(LAST_STEP)
  })

  it('valida productos sin nombre y WhatsApp incompleto', () => {
    const draft = draftFromTemplate('cafeteria')
    expect(stepError(STEP_IDS.indexOf('servicios'), { ...draft, items: [{ name: '', price: '' }] })).toMatch(/nombre/)
    expect(stepError(STEP_IDS.indexOf('contacto'), { ...draft, whatsapp: '8888' })).toMatch(/8 dígitos/)
    expect(stepError(STEP_IDS.indexOf('contacto'), { ...draft, whatsapp: '8888-8888' })).toBeNull()
    expect(stepError(STEP_IDS.indexOf('contacto'), { ...draft, whatsapp: '' })).toBeNull()
  })
})

describe('vista previa de la página blanca: borrador', () => {
  it('la plantilla cambia los textos pero conserva el WhatsApp y la forma del logo', () => {
    const state = run([
      { type: 'field', key: 'whatsapp', value: '88887777' },
      { type: 'shape', value: 'square' },
      { type: 'template', id: 'taller' },
    ])
    expect(state.draft.name).toBe('Taller Hermanos Mora')
    expect(state.draft.whatsapp).toBe('88887777')
    expect(state.draft.logoShape).toBe('square')
  })

  it('agrega hasta seis productos y nunca deja la lista vacía', () => {
    const many = run(Array.from({ length: 10 }, () => ({ type: 'addItem' }) as PreviewAction))
    expect(many.draft.items).toHaveLength(6)
    const one = run([
      { type: 'removeItem', index: 0 },
      { type: 'removeItem', index: 0 },
      { type: 'removeItem', index: 0 },
    ])
    expect(one.draft.items).toHaveLength(1)
  })

  it('recorta los textos demasiado largos', () => {
    const state = run([{ type: 'field', key: 'name', value: 'x'.repeat(200) }])
    expect(state.draft.name).toHaveLength(40)
  })

  it('al editar después de publicar, la página vuelve a "sin publicar"', () => {
    const done = { ...initialState(), publish: 'done' as const }
    expect(run([{ type: 'field', key: 'lead', value: 'Nuevo' }], done).publish).toBe('idle')
  })
})

describe('vista previa de la página blanca: ayudas', () => {
  it('arma iniciales, dirección de ejemplo y enlace de WhatsApp', () => {
    expect(initials('Café La Esquina')).toBe('CL')
    expect(initials('  ')).toBe('B')
    expect(slugify('Café La Esquina & Co.')).toBe('cafe-la-esquina-co')
    expect(slugify('***')).toBe('mi-negocio')
    expect(whatsappLink('8888 7777', 'Café')).toMatch(/^https:\/\/wa\.me\/50688887777\?text=/)
    expect(whatsappLink('123', 'Café')).toBeNull()
  })

  it('elige texto blanco o negro según el color de marca', () => {
    expect(previewTheme('#0a0a0b').onAccent).toBe('#ffffff')
    expect(previewTheme('#ffe066').onAccent).toBe('#0a0a0b')
    expect(previewTheme('no-es-color').accent).toBe('rgb(47, 91, 255)')
  })

  it('el resumen para contacto lleva marca, productos y WhatsApp', () => {
    const summary = draftSummary({ ...draftFromTemplate('cafeteria'), whatsapp: '88887777' })
    expect(summary).toContain('Café La Esquina')
    expect(summary).toContain('Capuchino')
    expect(summary).toContain('+506 88887777')
  })

  it('guarda y recupera el avance, y descarta datos dañados', () => {
    const state = run([{ type: 'next' }, { type: 'field', key: 'name', value: 'Soda Doña Ana' }])
    const restored = restoreState(serializeState(state))
    expect(restored.step).toBe(1)
    expect(restored.draft.name).toBe('Soda Doña Ana')
    expect(restoreState('{malo').step).toBe(0)
    expect(restoreState(JSON.stringify({ draft: { name: 1 } })).draft.name).toBe(
      initialState().draft.name,
    )
    expect(restoreState(JSON.stringify({ step: 99, draft: { ...state.draft } })).step).toBe(
      LAST_STEP,
    )
  })
})

describe('foto propia de portada', () => {
  it('al subirla se usa; al quitarla vuelve el color', () => {
    const withPhoto = run([{ type: 'coverPhoto', present: true }])
    expect(withPhoto.draft.cover).toBe('propia')
    expect(run([{ type: 'coverPhoto', present: false }], withPhoto).draft.cover).toBe('color')
  })

  it('sin foto no toca una portada que no sea la propia', () => {
    const start = initialState()
    expect(run([{ type: 'coverPhoto', present: false }], start)).toBe(start)
  })
})
