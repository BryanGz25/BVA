import { test } from 'node:test'
import assert from 'node:assert/strict'
import { attentionProblems } from '../src/catalog/atencion.js'
import { disponibilidad, partOfDay, preferredHour, preferredPart, type Availability, type RunMemory, type SlotPreference } from '../src/index.js'
import { ctx } from './fixtures.js'

/** Contexto cuyo puerto devuelve `result` y anota la preferencia que recibió. */
function withSlots(result: Availability) {
  const seen: Array<SlotPreference | null | undefined> = []
  const context = {
    ...ctx,
    data: { ...ctx.data, availableSlots: async (_s: string, _f: Date, _t: Date, _p?: string | null, preference?: SlotPreference | null) => (seen.push(preference), result) },
  }
  return { context, seen }
}
const slot = (horaLocal: string) => ({ slotId: `s-${horaLocal}`, fechaLocal: '2026-11-26', horaLocal, profesional: 'Dra. Vargas' })
const base = { servicio: 'Limpieza dental', duracionMin: 30, horariosLibres: 12 }
const args = (extra: Record<string, unknown> = {}) => ({ servicio: 'Limpieza', desde: '2026-11-26', hasta: '2026-11-26', profesional: null, hora: null, franja: null, ...extra })

test('hora y franja: formato de 24 h y franjas válidas', () => {
  assert.equal(preferredHour('9:00'), '09:00')
  assert.equal(preferredHour(' 15:30 '), '15:30')
  assert.equal(preferredHour(null), null)
  for (const bad of ['3 pm', '24:00', '15', '15:7']) assert.throws(() => preferredHour(bad), /HH:MM/, bad)
  assert.equal(preferredPart('Tarde'), 'tarde')
  assert.equal(preferredPart('manana'), 'mañana')
  assert.equal(preferredPart(undefined), null)
  assert.throws(() => preferredPart('madrugada'), /mañana, tarde, noche/)
  assert.deepEqual(['08:00', '11:30', '12:00', '17:30', '18:00', '23:30'].map(partOfDay), ['mañana', 'mañana', 'tarde', 'tarde', 'noche', 'noche'])
})

test('disponibilidad pasa la hora o la franja al puerto; la hora manda; sin ninguna, null', async () => {
  const { context, seen } = withSlots({ ...base, huecos: [slot('15:00')], pedido: { hora: '15:00', franja: null, hayEspacio: true } })
  await disponibilidad.execute(args({ hora: '15:00', franja: 'tarde' }), context)
  await disponibilidad.execute(args({ franja: 'tarde' }), context)
  await disponibilidad.execute(args(), context)
  // Llamadas de antes (sin hora ni franja en los argumentos) siguen sirviendo.
  await disponibilidad.execute({ servicio: 'Limpieza', desde: null, hasta: null, profesional: null }, context)
  assert.deepEqual(seen, [{ hora: '15:00', franja: null }, { hora: null, franja: 'tarde' }, null, null])
  await assert.rejects(disponibilidad.execute(args({ hora: 'tres' }), context), /HH:MM/)
})

test('a esa hora no hay: el aviso le dice a la IA que lo diga y ofrezca los cercanos', async () => {
  const { context } = withSlots({ ...base, huecos: [slot('14:00'), slot('16:00')], pedido: { hora: '15:00', franja: null, hayEspacio: false } })
  const result = (await disponibilidad.execute(args({ hora: '15:00' }), context)) as { aviso?: string }
  assert.match(result.aviso ?? '', /A las 15:00 no hay espacio.*más cercanos/)
  const franja = withSlots({ ...base, huecos: [slot('09:00')], pedido: { hora: null, franja: 'noche', hayEspacio: false } })
  assert.match(((await disponibilidad.execute(args({ franja: 'noche' }), franja.context)) as { aviso?: string }).aviso ?? '', /noche no hay espacio/)
  const libre = withSlots({ ...base, huecos: [slot('15:00')], pedido: { hora: '15:00', franja: null, hayEspacio: true } })
  assert.equal(((await disponibilidad.execute(args({ hora: '15:00' }), libre.context)) as { aviso?: string }).aviso, undefined)
})

/* ---------- verify del agente de atención ---------- */

const memory = (mensaje: string, results: Record<string, unknown[]>): RunMemory => ({
  input: { mensaje, contactoVerificado: { telefono: '+50688881234', correo: null } },
  now: new Date(),
  tools: ['disponibilidad', 'agendar_cita'],
  calls: [],
  results: <T>(tool: string) => (results[tool] ?? []) as T[],
})
const out = (respuesta: string) => ({ respuesta, intencion: 'cita', escalar: false, motivoEscalamiento: null, prospectoId: null })
const check = (respuesta: string, mensaje: string, availability: unknown) =>
  attentionProblems(out(respuesta), memory(mensaje, { disponibilidad: [availability] }), { canRegister: false, agenda: true })

test('verify: si la persona dijo una hora, se consulta con hora', () => {
  const sinHora = { ...base, huecos: [slot('08:00'), slot('08:30')], pedido: null }
  for (const mensaje of ['¿Tienen mañana a las 3 de la tarde?', 'Quiero el jueves a las 15:00', 'a la 1 me sirve', '¿a las 4pm?']) {
    assert.match(check('Tengo a las 08:00 o 08:30.', mensaje, sinHora).join(), /consulta disponibilidad con hora/, mensaje)
  }
  assert.deepEqual(check('Tengo a las 08:00 o 08:30.', 'Quiero una cita mañana', sinHora), [], 'sin hora no se exige')
})

test('verify: sin espacio a la hora pedida, la respuesta lo dice y puede nombrar esa hora', () => {
  const lleno = { ...base, huecos: [slot('14:00'), slot('16:00')], pedido: { hora: '15:00', franja: null, hayEspacio: false } }
  const mensaje = 'Quiero mañana a las 3 de la tarde'
  assert.deepEqual(check('A las 15:00 no tenemos espacio. Le puedo ofrecer 14:00 o 16:00.', mensaje, lleno), [])
  assert.deepEqual(check('Las 15:00 ya están ocupadas; tengo 14:00 o 16:00.', mensaje, lleno), [])
  assert.match(check('Le puedo ofrecer 14:00 o 16:00.', mensaje, lleno).join(), /A las 15:00 no hay espacio: díselo/)
  // Una hora que no salió de disponibilidad (ni es la pedida) sigue siendo inventada.
  assert.match(check('A las 15:00 no hay; tengo 17:00.', mensaje, lleno).join(), /17:00 no salieron de disponibilidad/)
  // Con espacio, ofrecerla sin más está bien.
  const libre = { ...base, huecos: [slot('15:00'), slot('15:30')], pedido: { hora: '15:00', franja: null, hayEspacio: true } }
  assert.deepEqual(check('Sí, tengo a las 15:00 o 15:30.', mensaje, libre), [])
})
