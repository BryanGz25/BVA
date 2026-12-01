import { describe, expect, it } from 'vitest'
import { IDLE_POLICY, idlePhase, shouldPing } from './idleSession'

const min = 60_000

describe('cierre por inactividad', () => {
  it('avisa el último minuto y cierra a los 5 minutos, igual que el servidor', () => {
    expect(IDLE_POLICY.idleMs).toBe(5 * min)
    expect(idlePhase(3 * min, 0)).toEqual({ phase: 'active' })
    expect(idlePhase(4 * min, 0)).toEqual({ phase: 'warning', secondsLeft: 60 })
    expect(idlePhase(4.5 * min, 0)).toEqual({ phase: 'warning', secondsLeft: 30 })
    expect(idlePhase(5 * min, 0)).toEqual({ phase: 'expired' })
  })

  it('renueva en el servidor como mucho una vez por minuto', () => {
    expect(shouldPing(30_000, 0)).toBe(false)
    expect(shouldPing(min, 0)).toBe(true)
  })
})
