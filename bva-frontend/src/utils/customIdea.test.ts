import { describe, expect, it } from 'vitest'
import {
  ideaReducer,
  ideaSummary,
  initialIdea,
  restoreIdea,
  serializeIdea,
  suggestPath,
  type IdeaAction,
  type IdeaState,
} from './customIdea'

const run = (actions: IdeaAction[], from: IdeaState = initialIdea()) => actions.reduce(ideaReducer, from)

const complete = run([
  { type: 'toggle', field: 'kinds', id: 'sistema' },
  { type: 'next' },
  { type: 'text', field: 'problem', value: 'Anoto los pedidos en un cuaderno y se me pierden.' },
  { type: 'toggle', field: 'today', id: 'mano' },
  { type: 'next' },
  { type: 'toggle', field: 'users', id: 'equipo' },
  { type: 'pick', field: 'size', id: 'pocos' },
  { type: 'next' },
  { type: 'pick', field: 'timeline', id: 'mes' },
  { type: 'pick', field: 'budget', id: 'medio' },
  { type: 'next' },
])

describe('asistente de ideas', () => {
  it('no avanza sin responder y marca el error', () => {
    const s = run([{ type: 'next' }])
    expect(s.step).toBe(0)
    expect(s.blocked).toBe(true)
  })

  it('recorre los cinco pasos con respuestas válidas', () => {
    expect(complete.step).toBe(4)
    expect(complete.reached).toBe(4)
  })

  it('«Aún no lo sé» excluye a las demás opciones', () => {
    const s = run([
      { type: 'toggle', field: 'kinds', id: 'app' },
      { type: 'toggle', field: 'kinds', id: 'nose' },
    ])
    expect(s.kinds).toEqual(['nose'])
    expect(run([{ type: 'toggle', field: 'kinds', id: 'ia' }], s).kinds).toEqual(['ia'])
  })

  it('ignora opciones que no existen y no deja saltar pasos incompletos', () => {
    expect(run([{ type: 'toggle', field: 'kinds', id: 'hackear' }]).kinds).toEqual([])
    expect(run([{ type: 'goTo', step: 3 }]).step).toBe(0)
  })

  it('sugiere el camino más simple que resuelve la idea', () => {
    const withKinds = (...kinds: string[]) => ({ ...initialIdea(), kinds })
    expect(suggestPath(withKinds('web'))).toBe('blanca')
    expect(suggestPath(withKinds('web', 'ia'))).toBe('modular')
    expect(suggestPath(withKinds('ia', 'app'))).toBe('medida')
    expect(suggestPath({ ...withKinds('automatizar'), size: 'masivo' })).toBe('medida')
    expect(suggestPath(withKinds('nose'))).toBeNull()
  })

  it('arma un resumen legible para el mensaje', () => {
    const text = ideaSummary({ ...complete, business: 'Ferretería Rojas' })
    expect(text).toContain('• Negocio: Ferretería Rojas')
    expect(text).toContain('Un sistema para mi negocio')
    expect(text).toContain('Mi equipo · 1 a 5 personas')
    expect(text).toContain('En 1 a 3 meses · ₡500 000 a ₡2 000 000')
  })

  it('se guarda y se restaura; lo inválido se descarta', () => {
    expect(restoreIdea(serializeIdea(complete))).toMatchObject({ step: 4, kinds: ['sistema'], budget: 'medio' })
    expect(restoreIdea('{"kinds":["x"],"step":4}')).toMatchObject({ step: 0, kinds: [] })
    expect(restoreIdea('no es json')).toEqual(initialIdea())
  })
})
