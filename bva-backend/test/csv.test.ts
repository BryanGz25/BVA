import { test } from 'node:test'
import assert from 'node:assert/strict'
process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
const { csvCell, csvLabel } = await import('../src/utils/csv.js')

test('CSV usa fecha y hora de Costa Rica y cambia de día', () => {
  assert.equal(csvCell(new Date('2026-12-01T06:12:00.000Z')), '"01/12/2026 00:12"')
  assert.equal(csvCell('2026-12-01T05:12:00.000Z'), '"30/11/2026 23:12"')
  assert.equal(csvCell('2026-12-01'), '"01/12/2026"')
})
test('CSV traduce valores y conserva la protección contra fórmulas', () => {
  assert.equal(csvLabel('in_route'), 'En ruta')
  assert.equal(csvLabel('web'), 'Sitio web')
  assert.equal(csvLabel('unknown'), 'unknown')
  for (const value of ['=1+1', '+1', '-1', '@SUM', '\tformula', '\rformula']) {
    assert.equal(csvCell(value), `"'${value}"`)
  }
})
