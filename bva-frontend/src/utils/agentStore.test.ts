import { agentStore as text } from '../content/es'
import { describe, expect, it } from 'vitest'
import { alreadyOwned, packSavings, subscriptionLabel, usagePercent, usd } from './agentStore'
import type { Product } from '../services/agentStoreService'
const product = (code: string, total: string): Product => ({
  id: code,
  code,
  name: code,
  total,
  price: total,
  tax: '0',
  kind: 'agent',
  currency: 'CRC',
  includedRuns: 100,
  agents: [],
  isActive: true,
})
describe('tienda de agentes', () => {
  it('formatea las ejecuciones con separadores de es-CR', () => {
    const n = (2000).toLocaleString('es-CR')
    expect(text.runs(2000)).toBe(`${n} ejecuciones`)
    expect(text.used(2000, 20000, 1000)).toBe(
      `${n} usadas / ${(20000).toLocaleString('es-CR')} incluidas + ${(1000).toLocaleString('es-CR')} extra`,
    )
    expect(text.trialLead(7, 2000)).toContain(n)
  })
  it('calcula el ahorro con IVA y evita ahorros negativos o incompletos', () => {
    const pack = {
      ...product('pack', '150'),
      kind: 'pack' as const,
      agents: [
        { code: 'a', name: 'A', runs: 100 },
        { code: 'b', name: 'B', runs: 100 },
      ],
    }
    expect(packSavings(pack, [product('a', '100'), product('b', '100')])).toBe(50)
    expect(packSavings(pack, [product('a', '100')])).toBe(0)
    expect(packSavings({ ...pack, total: '300' }, [product('a', '100'), product('b', '100')])).toBe(
      0,
    )
  })
  it('traduce los estados y muestra la fecha limite de gracia', () => {
    expect(subscriptionLabel({ status: 'active', graceUntil: null })).toBe('Activa')
    expect(subscriptionLabel({ status: 'paused', graceUntil: null })).toBe('Pausada')
    expect(subscriptionLabel({ status: 'cancelled', graceUntil: null })).toBe('Cancelada')
    expect(subscriptionLabel({ status: 'grace', graceUntil: '2026-12-15T12:00:00Z' })).toMatch(
      /En gracia.*2026/,
    )
  })
  it('incluye extras y limita el porcentaje sin dividir por cero', () => {
    expect(usagePercent(50, 100, 100)).toBe(25)
    expect(usagePercent(300, 100, 100)).toBe(100)
    expect(usagePercent(1, 0, 0)).toBe(0)
    expect(usagePercent(-1, 100, 0)).toBe(0)
  })
})

describe('alreadyOwned', () => {
  const sub = (status: 'active' | 'grace' | 'paused' | 'cancelled', codes: string[]) => ({ status, agents: codes.map((code) => ({ code, name: code })) })
  const agents = (...codes: string[]) => ({ agents: codes.map((code) => ({ code, name: code, runs: 10 })) })
  it('lo contratado en una suscripción vigente, en gracia o pausada ya no se vende', () => {
    expect(alreadyOwned(agents('rrhh'), [sub('active', ['rrhh'])])).toBe(true)
    expect(alreadyOwned(agents('rrhh'), [sub('paused', ['rrhh'])])).toBe(true)
    expect(alreadyOwned(agents('rrhh', 'redes'), [sub('grace', ['rrhh']), sub('active', ['redes'])])).toBe(true)
  })
  it('una suscripción cancelada o un paquete con algo nuevo sí se pueden comprar', () => {
    expect(alreadyOwned(agents('rrhh'), [sub('cancelled', ['rrhh'])])).toBe(false)
    expect(alreadyOwned(agents('rrhh', 'redes'), [sub('active', ['rrhh'])])).toBe(false)
    expect(alreadyOwned(agents(), [])).toBe(false)
  })
})
describe('monto en dólares de PayPal', () => {
  it('redondea igual que el servidor, con un centavo como mínimo', () => {
    expect(usd('11300.00', 500)).toBe('22.60')
    expect(usd(25000, 500)).toBe('50.00')
    expect(usd('1', 500)).toBe('0.01')
  })
})
