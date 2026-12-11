import { test } from 'node:test'
import assert from 'node:assert/strict'
import { financeReport } from '../src/services/financeReport.js'

/** Finanzas: MRR por mes, bajas, cuentas por cobrar por antigüedad y pagos por confirmar. */
const now = new Date('2026-12-15T18:00:00Z')
const sub = (over: Record<string, unknown>) =>
  ({ id: 1, tenantId: 1, plan: 'growth', status: 'active', billingCycle: 'monthly', price: '30000', currency: 'CRC', currentPeriodStart: '2026-12-01', currentPeriodEnd: '2027-01-01', cancelledAt: null, createdAt: new Date('2026-09-10T15:00:00Z'), ...over }) as never

test('MRR por mes: suma desde el alta hasta la cancelación; las anuales entre 12 y las de prueba no cuentan', () => {
  const [crc] = financeReport(
    [
      sub({ id: 1 }),
      sub({ id: 2, billingCycle: 'yearly', price: '120000', createdAt: new Date('2026-11-05T15:00:00Z') }),
      sub({ id: 3, status: 'cancelled', cancelledAt: new Date('2026-11-20T15:00:00Z') }),
      sub({ id: 4, status: 'trialing', price: '0' }),
    ],
    [],
    now,
  )
  assert.ok(crc)
  assert.equal(crc.history.length, 12)
  const oct = crc.history.find((h) => h.month === '2026-10')!
  const nov = crc.history.find((h) => h.month === '2026-11')!
  const dec = crc.history.at(-1)!
  assert.equal(oct.mrr, '60000.00')
  assert.equal(nov.mrr, '40000.00')
  assert.equal(nov.cancelled, 1)
  assert.equal(nov.added, 1)
  assert.equal(nov.churnPercent, 50)
  assert.equal(dec.mrr, '40000.00')
  assert.equal(dec.churnPercent, 0)
  assert.equal(crc.history.find((h) => h.month === '2026-08')!.churnPercent, null)
  assert.equal(crc.mrr, '40000.00')
  assert.equal(crc.arr, '480000.00')
  assert.equal(crc.arpa, '20000.00')
})

test('cuentas por cobrar: atraso por antigüedad, las más viejas primero; los pagos por confirmar aparte', () => {
  const [crc] = financeReport(
    [
      sub({ id: 1, tenantId: 1, currentPeriodEnd: '2026-12-12' }),
      sub({ id: 2, tenantId: 2, currentPeriodEnd: '2026-10-01', status: 'past_due' }),
      sub({ id: 3, tenantId: 3, currentPeriodEnd: '2026-08-01', status: 'cancelled' }),
      sub({ id: 4, tenantId: 4, currentPeriodEnd: '2026-12-01', status: 'trialing', price: '0' }),
    ],
    [{ amount: '15000', currency: 'CRC', createdAt: new Date('2026-12-01T15:00:00Z') } as never],
    now,
  )
  assert.ok(crc)
  assert.deepEqual(crc.aging.map((a) => [a.bucket, a.count]), [['1-5', 1], ['6-30', 0], ['31-60', 0], ['61-90', 1], ['90+', 0]])
  assert.equal(crc.receivable, '60000.00')
  assert.deepEqual(crc.overdue.map((o) => [o.tenantId, o.days]), [[2, 75], [1, 3]])
  assert.deepEqual(crc.pendingPayments, { count: 1, total: '15000.00', oldestDays: 14 })
})
