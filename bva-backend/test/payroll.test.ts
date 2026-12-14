import { test } from 'node:test'
import assert from 'node:assert/strict'
import { aguinaldo, aguinaldoPeriod, monthsBetween, vacationDays } from '../src/services/payroll.js'

test('aguinaldo: periodo de diciembre a noviembre, pago antes del 20 de diciembre', () => {
  assert.deepEqual(aguinaldoPeriod('2026-12-14'), { from: '2025-12-01', to: '2026-11-30', payBy: '2026-12-20' })
})

test('aguinaldo: un año completo es un salario; quien entró a mitad de periodo recibe la parte', () => {
  assert.equal(aguinaldo(600000, '2020-03-01', '2026-12-14'), 600000)
  assert.equal(aguinaldo(600000, null, '2026-12-14'), 600000)
  assert.equal(aguinaldo(600000, '2026-06-01', '2026-12-14'), 300000)
  assert.equal(aguinaldo(600000, '2026-12-01', '2026-12-14'), 0, 'entró después del corte')
})

test('meses trabajados y vacaciones ganadas', () => {
  assert.equal(monthsBetween('2025-12-01', '2026-11-30'), 12)
  assert.equal(monthsBetween('2026-06-01', '2026-11-30'), 6)
  assert.equal(vacationDays('2025-12-14', '2026-12-14'), 12)
  assert.equal(vacationDays('2026-06-14', '2026-12-14'), 6)
  assert.equal(vacationDays(null, '2026-12-14'), 0)
})
