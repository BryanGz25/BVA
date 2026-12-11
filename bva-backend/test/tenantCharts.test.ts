import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dayRange, fillDays } from '../src/services/tenantCharts.js'

test('dayRange: días seguidos, cruzando el fin de mes', () => {
  assert.deepEqual(dayRange('2026-01-30', 4), ['2026-01-30', '2026-01-31', '2026-02-01', '2026-02-02'])
})

test('fillDays: suma por día, rellena con 0 e ignora lo que cae fuera del rango', () => {
  const days = dayRange('2026-03-01', 3)
  const rows = [
    { day: '2026-03-01', value: 10.5 },
    { day: '2026-03-01', value: 0.25 },
    { day: '2026-03-03', value: 2 },
    { day: '2026-02-28', value: 99 },
  ]
  assert.deepEqual(fillDays(days, rows), [
    { day: '2026-03-01', value: 10.75 },
    { day: '2026-03-02', value: 0 },
    { day: '2026-03-03', value: 2 },
  ])
})
