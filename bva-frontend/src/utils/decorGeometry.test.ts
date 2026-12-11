import { describe, expect, it } from 'vitest'
import { spots, starFacets, wireAngle, wirePath, wireY } from './decorGeometry'

describe('geometría de la guirnalda', () => {
  it('el hilo baja al centro de cada tramo y sube en los extremos', () => {
    expect(wireY(0, 100, 8)).toBe(3)
    expect(wireY(50, 100, 8)).toBe(11)
    expect(wireY(150, 100, 8)).toBe(11)
    expect(wireY(100, 100, 8)).toBe(3)
  })

  it('la inclinación es plana al centro y opuesta a cada lado', () => {
    expect(wireAngle(50, 100, 8)).toBeCloseTo(0)
    expect(wireAngle(10, 100, 8)).toBeGreaterThan(0)
    expect(wireAngle(90, 100, 8)).toBeLessThan(0)
  })

  it('el trazo tiene una curva por tramo', () => {
    expect(wirePath(300, 100, 8)).toBe('M0 3 Q50 19 100 3 Q150 19 200 3 Q250 19 300 3')
  })

  it('reparte los adornos a lo largo', () => {
    expect(spots(100, 40)).toEqual([20, 60, 100])
  })

  it('la estrella tiene 10 caras', () => {
    const facets = starFacets(10)
    expect(facets).toHaveLength(5)
    expect(facets[0]!.light.split(' ')).toHaveLength(3)
    expect(facets[0]!.light).toContain('0.00,-10.00')
  })
})
