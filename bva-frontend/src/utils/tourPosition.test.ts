import { describe, expect, it } from 'vitest'
import { placeTourCard } from './tourPosition'

const card = { width: 360, height: 200 }
const desktop = { width: 1440, height: 900 }

describe('placeTourCard', () => {
  it('en celular (o sin elemento) va como hoja abajo', () => {
    expect(placeTourCard({ top: 100, left: 10, width: 300, height: 50 }, card, { width: 390, height: 800 })).toEqual({ kind: 'sheet' })
    expect(placeTourCard(null, card, desktop)).toEqual({ kind: 'sheet' })
  })

  it('prefiere debajo del elemento, centrada y sin salirse de la pantalla', () => {
    const place = placeTourCard({ top: 100, left: 0, width: 200, height: 60 }, card, desktop)
    expect(place).toEqual({ kind: 'float', side: 'below', top: 176, left: 16 })
  })

  it('si abajo no cabe, va encima', () => {
    const place = placeTourCard({ top: 600, left: 500, width: 400, height: 250 }, card, desktop)
    expect(place).toMatchObject({ kind: 'float', side: 'above', top: 384 })
  })

  it('un elemento alto (la vista previa) deja la tarjeta a un lado', () => {
    const place = placeTourCard({ top: 80, left: 520, width: 880, height: 800 }, card, desktop)
    expect(place).toMatchObject({ kind: 'float', side: 'left', left: 144 })
  })

  it('si no cabe en ningún lado, va como hoja', () => {
    expect(placeTourCard({ top: 20, left: 20, width: 1400, height: 860 }, card, desktop)).toEqual({ kind: 'sheet' })
  })
})
