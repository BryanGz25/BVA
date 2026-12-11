import { describe, expect, it } from 'vitest'
import { activeAgents, canContract, invoiceSections, standingTone } from './billingStatement'
import type { Statement } from '../services/billingService'

const line = (id: string, concept: 'plan' | 'agent', monthly: number, status = 'active') => ({
  id, concept, label: id, detail: '', status, cycle: 'monthly' as const, amount: monthly, monthly, periodEnd: '2026-12-20', cancelAtPeriodEnd: false,
})

const statement: Statement = {
  standing: 'al_dia',
  currency: 'CRC',
  lines: [line('plan', 'plan', 22500), line('facturas', 'agent', 16800), line('ventas', 'agent', 11200, 'paused')],
  totals: { plan: 22500, agents: 28000, monthly: 50500 },
  nextCharge: '2026-12-20',
  payments: [],
  paypal: null,
}

describe('factura del panel', () => {
  it('junta: una sola sección con el total del mes', () => {
    const [all, ...rest] = invoiceSections(statement, 'junta')
    expect(rest).toHaveLength(0)
    expect(all).toMatchObject({ id: 'all', subtotal: 50500 })
    expect(all!.lines).toHaveLength(3)
  })

  it('separada: página y módulos por un lado, agentes por otro; sin agentes no hay sección vacía', () => {
    expect(invoiceSections(statement, 'separada').map((s) => [s.id, s.subtotal])).toEqual([['plan', 22500], ['agents', 28000]])
    const onlyPlan = { ...statement, lines: [statement.lines[0]!] }
    expect(invoiceSections(onlyPlan, 'separada').map((s) => s.id)).toEqual(['plan'])
    expect(invoiceSections({ ...statement, lines: [] }, 'junta')).toEqual([])
  })

  it('con un pago pendiente no se contrata nada nuevo', () => {
    expect(canContract('al_dia')).toBe(true)
    expect(canContract('sin_plan')).toBe(true)
    expect(canContract('gracia')).toBe(false)
    expect(canContract('vencida')).toBe(false)
    expect(standingTone('gracia')).toBe('warn')
    expect(standingTone('vencida')).toBe('error')
  })

  it('cuenta los agentes vigentes, sin los pausados', () => {
    expect(activeAgents(statement)).toBe(1)
  })
})
