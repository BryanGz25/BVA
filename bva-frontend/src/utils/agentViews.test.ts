import { describe, expect, it } from 'vitest'
import { agendaSummary, agendaWeek, debtAging, knowledgeReadiness, mediaGallery, postBoard, stockLevels } from './agentViews'

// 15 dic 2026, 10:00 en Costa Rica (UTC−6).
const NOW = new Date('2026-12-15T16:00:00Z')

describe('agenda de la semana', () => {
  const rows = [
    { id: 2, startsAt: '2026-12-15T19:00:00Z', customer: 'Carlos', service: 'Valoración', status: 'scheduled' },
    { id: 1, startsAt: '2026-12-15T14:00:00Z', customer: 'José', service: 'Limpieza', status: 'confirmed', customerPhone: '+50680000002' },
    { id: 3, startsAt: '2026-12-17T15:00:00Z', customer: 'Ana', status: 'scheduled', customerPhone: '+506', approvalUntil: '2026-12-16T00:00:00Z' },
    { id: 4, startsAt: '2026-12-16T15:00:00Z', customer: 'Anulada', status: 'cancelled', customerPhone: '+506' },
    { id: 5, startsAt: '2026-12-30T15:00:00Z', customer: 'Fuera', status: 'scheduled', customerPhone: '+506' },
  ]
  const days = agendaWeek(rows, NOW)

  it('arma siete días desde hoy, con las citas en orden de hora', () => {
    expect(days).toHaveLength(7)
    expect(days[0]).toMatchObject({ key: '2026-12-15', today: true })
    expect(days[0]!.items.map((i) => i.customer)).toEqual(['José', 'Carlos'])
  })

  it('deja fuera las anuladas y las de otra semana', () => {
    expect(days.flatMap((d) => d.items).map((i) => i.id)).toEqual([1, 2, 3])
  })

  it('marca lo que necesita a una persona: sin teléfono o por aprobar', () => {
    expect(days[0]!.items[1]).toMatchObject({ customer: 'Carlos', noPhone: true, awaiting: false })
    expect(days[2]!.items[0]).toMatchObject({ customer: 'Ana', noPhone: false, awaiting: true })
    expect(agendaSummary(days)).toEqual({ total: 3, noPhone: 1, awaiting: 1 })
  })
})

describe('lo que le deben', () => {
  it('ordena de la más atrasada a la menos y elige el tono por los días', () => {
    const aging = debtAging(
      [
        { id: 1, customer: 'A', number: 'F-1', dueDate: '2026-12-05', balance: '45000' },
        { id: 2, customer: 'B', number: 'F-2', dueDate: '2026-11-04', balance: '90000' },
        { id: 3, customer: 'C', number: 'F-3', dueDate: '2026-09-01', balance: '10000' },
        { id: 4, customer: 'D', number: 'F-4', dueDate: '2026-09-01', balance: '0' },
      ],
      NOW,
    )
    expect(aging.total).toBe(145000)
    expect(aging.items.map((i) => [i.customer, i.days, i.tone])).toEqual([
      ['C', 105, 'formal'],
      ['B', 41, 'firm'],
      ['A', 10, 'soft'],
    ])
    expect(aging.items[1]!.share).toBe(1)
  })
})

describe('existencias', () => {
  it('pone primero lo agotado y mide cuánto queda contra 10 unidades', () => {
    const items = stockLevels([
      { id: 1, name: 'Pasta', stock: 4 },
      { id: 2, name: 'Hilo', stock: 0 },
      { id: 3, name: 'Cepillo', stock: 25 },
    ])
    expect(items.map((i) => [i.name, i.level, i.out])).toEqual([
      ['Hilo', 0, true],
      ['Pasta', 0.4, false],
      ['Cepillo', 1, false],
    ])
  })
})

describe('redes, multimedia y base de conocimiento', () => {
  const posts = [
    { id: 1, title: 'Promo', network: 'instagram', status: 'approved', scheduledFor: '2026-12-20T16:00:00Z', mediaUrl: 'https://x.cr/a.jpg' },
    { id: 2, title: 'Antes', network: 'facebook', status: 'approved', scheduledFor: '2026-12-18T16:00:00Z', mediaUrl: 'https://x.cr/v.mp4' },
    { id: 3, title: 'Idea', network: 'tiktok', status: 'draft' },
    { id: 4, title: 'No', network: 'facebook', status: 'rejected' },
  ]

  it('agrupa las publicaciones por etapa y ordena las aprobadas por fecha de salida', () => {
    const board = postBoard(posts)
    expect(board.map((c) => c.stage)).toEqual(['draft', 'in_review', 'approved', 'rejected'])
    expect(board[2]!.items.map((i) => i.id)).toEqual([2, 1])
    expect(board[0]!.items[0]).toMatchObject({ id: 3, when: '' })
  })

  it('pone primero lo que no tiene imagen y deja fuera las rechazadas', () => {
    const gallery = mediaGallery(posts)
    expect(gallery.items.map((i) => [i.id, i.kind])).toEqual([[3, 'none'], [1, 'image'], [2, 'video']])
    expect(gallery.missing).toBe(1)
  })

  it('marca lo que el asistente no sabrá contestar: sin precio o sin descripción', () => {
    const k = knowledgeReadiness([
      { id: 1, name: 'Limpieza', price: 25000, description: 'Limpieza dental completa con flúor' },
      { id: 2, name: 'Blanqueamiento', price: 0, description: '' },
      { id: 3, name: 'Revisión', price: 15000, description: 'Corta' },
    ])
    expect(k.items.map((i) => [i.id, i.gaps])).toEqual([[2, ['price', 'description']], [3, ['description']], [1, []]])
    expect(k).toMatchObject({ ready: 1, total: 3 })
  })
})
