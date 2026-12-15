import { test } from 'node:test'
import assert from 'node:assert/strict'
import { disponibilidad, zonedTime } from '../src/index.js'
import { calls, ctx } from './fixtures.js'

test('zonedTime: hora local a UTC, incluida la medianoche (24:00)', () => {
  assert.equal(zonedTime('2026-11-26', '23:30', 'America/Costa_Rica').toISOString(), '2026-11-27T05:30:00.000Z')
  assert.equal(zonedTime('2026-11-26', '24:00', 'America/Costa_Rica').toISOString(), '2026-11-27T06:00:00.000Z')
  assert.equal(zonedTime('2026-07-01', '09:00', 'America/New_York').toISOString(), '2026-07-01T13:00:00.000Z', 'horario de verano')
})

test('disponibilidad: días locales a UTC, empieza hoy si piden un día pasado y no pasa de 14 días', async () => {
  calls.length = 0
  const result = await disponibilidad.execute({ servicio: 'Limpieza', desde: '2026-11-20', hasta: null, profesional: null }, ctx)
  assert.equal((result as { desde: string }).desde, '2026-11-24', 'un día pasado empieza hoy')
  assert.equal((result as { hasta: string }).hasta, '2026-11-30')
  // Desde «ahora» (no la medianoche de hoy) hasta el 1 de diciembre a las 00:00 de Costa Rica.
  assert.equal(calls.at(-1), 'availableSlots:Limpieza:2026-11-24T15:00:00.000Z:2026-12-01T06:00:00.000Z:')
  await assert.rejects(disponibilidad.execute({ servicio: 'Limpieza', desde: '2026-11-25', hasta: '2026-12-15', profesional: null }, ctx), /14 días/)
  await assert.rejects(disponibilidad.execute({ servicio: 'Limpieza', desde: '2026-11-25', hasta: '2026-11-24', profesional: null }, ctx), /posterior/)
  assert.equal(disponibilidad.requires, 'agenda')
})
