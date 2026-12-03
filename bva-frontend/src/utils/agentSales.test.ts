import { describe, expect, it } from 'vitest'
import { filterSales, marginLabel, quotaUsage, salesCompanies } from './agentSales'

const rows = [
  { tenantId: 2, tenantName: 'Zeta', status: 'active' },
  { tenantId: '1', tenantName: 'Alfa', status: 'paused' },
  { tenantId: 2, tenantName: 'Zeta', status: 'paused' },
]

describe('venta de agentes', () => {
  it('filtra por empresa y estado', () => {
    expect(filterSales(rows, { company: '', status: '' })).toHaveLength(3)
    expect(filterSales(rows, { company: '2', status: 'paused' })).toEqual([rows[2]])
  })

  it('lista cada empresa una vez, en orden', () => {
    expect(salesCompanies(rows)).toEqual([{ id: '1', name: 'Alfa' }, { id: '2', name: 'Zeta' }])
  })

  it('muestra el porcentaje de margen solo si hubo cobros', () => {
    expect(marginLabel('1000', '250')).toContain('(75 %)')
    expect(marginLabel('0', '250')).not.toContain('%')
  })

  it('marca el cupo alto y agotado', () => {
    expect(quotaUsage(10, 100, 0).level).toBe('ok')
    expect(quotaUsage(80, 100, 0).level).toBe('high')
    expect(quotaUsage(150, 100, 50).level).toBe('full')
    expect(quotaUsage(0, 0, 0).percent).toBe(0)
  })
})
