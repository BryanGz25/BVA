import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { Sequelize } from 'sequelize'
import type { SlotPreference } from 'bva-agents'

process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.AGENTS_LLM_API_KEY = ''

const { initModels } = await import('../src/models/index.js')
const { availableSlots, decodeSlot, pickTimes, spread, MAX_SLOTS_PER_DAY } = await import('../src/services/availability.js')
const { createAgentDataPort } = await import('../src/services/agentDataPort.js')

/**
 * Huecos con hora o franja preferida, repartidos en el día y sin horarios repetidos cuando hay
 * varios profesionales. Todo en hora local; el slotId sigue siendo de la empresa y con vencimiento.
 */

const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(sequelize)

const TZ = 'America/Costa_Rica'
/** Lunes 11 de enero de 2027 (Costa Rica, UTC−6); «ahora» es el domingo anterior. */
const MONDAY = '2027-01-11'
const NOW = new Date('2027-01-10T12:00:00.000Z')
const DAY = { from: new Date(`${MONDAY}T06:00:00.000Z`), to: new Date('2027-01-12T06:00:00.000Z') }
/** Instante UTC de una hora local de ese lunes. */
const local = (hhmm: string) => new Date(Date.parse(`${MONDAY}T00:00:00.000Z`) + (Number(hhmm.slice(0, 2)) + 6) * 3_600_000 + Number(hhmm.slice(3)) * 60_000)

const ids = { clinica: '', otra: '', noche: '' }
const staff = { ana: '', luis: '' }
let serviceId = ''
let customerId = ''

before(async () => {
  await sequelize.sync({ force: true })
  const clinica = await m.Tenant.create({ slug: 'clinica-dia', name: 'Clínica Día', status: 'active', timezone: TZ })
  const otra = await m.Tenant.create({ slug: 'otra-dia', name: 'Otra', status: 'active', timezone: TZ })
  const noche = await m.Tenant.create({ slug: 'clinica-noche', name: 'Clínica Noche', status: 'active', timezone: TZ })
  Object.assign(ids, { clinica: String(clinica.id), otra: String(otra.id), noche: String(noche.id) })

  serviceId = String((await m.Service.create({ tenantId: clinica.id, name: 'Consulta general', durationMin: 30, price: '15000.00' })).id)
  await m.Service.create({ tenantId: otra.id, name: 'Consulta general', durationMin: 30, price: '9000.00' })
  await m.Service.create({ tenantId: noche.id, name: 'Consulta general', durationMin: 30, price: '15000.00' })
  staff.ana = String((await m.Staff.create({ tenantId: clinica.id, fullName: 'Dra. Ana Mora' })).id)
  staff.luis = String((await m.Staff.create({ tenantId: clinica.id, fullName: 'Dr. Luis Vega' })).id)
  customerId = String((await m.Customer.create({ tenantId: clinica.id, fullName: 'Laura', source: 'web' })).id)

  // Clínica: el lunes de 08:00 a 18:00 (20 horarios de 30 min), los dos profesionales con el horario de la empresa.
  await m.BusinessHours.create({ tenantId: clinica.id, weekday: 1, opensAt: '08:00', closesAt: '18:00' })
  // La otra empresa abre solo de 15:00 a 16:00: si se mezclaran, su 15:00 aparecería en la clínica.
  await m.BusinessHours.create({ tenantId: otra.id, weekday: 1, opensAt: '15:00', closesAt: '16:00' })
  // Noche: de 22:00 a 24:00 (las 23:30 locales son las 05:30 UTC del martes).
  await m.BusinessHours.create({ tenantId: noche.id, weekday: 1, opensAt: '22:00', closesAt: '24:00' })
})

after(() => sequelize.close())

const ask = (tenant: keyof typeof ids, preference: SlotPreference | null = null, staffName: string | null = null) =>
  availableSlots(ids[tenant], TZ, 'Consulta general', DAY.from, DAY.to, staffName, NOW, preference)
const hours = (result: { huecos: Array<{ horaLocal: string }> }) => result.huecos.map((h) => h.horaLocal)

/** Ocupa a los dos profesionales de `from` a `to` (hora local). */
async function busyBoth(from: string, to: string) {
  return Promise.all([staff.ana, staff.luis].map((staffId) =>
    m.Appointment.create({ tenantId: ids.clinica, customerId, serviceId, staffId, startsAt: local(from), endsAt: local(to), price: '1.00' })))
}

test('día de 08:00 a 18:00: pedir «a las 15:00» devuelve las 15:00 y los vecinos', async () => {
  const result = await ask('clinica', { hora: '15:00', franja: null })
  assert.ok(hours(result).includes('15:00'))
  assert.deepEqual(result.pedido, { hora: '15:00', franja: null, hayEspacio: true })
  assert.equal(result.huecos.length, MAX_SLOTS_PER_DAY)
  assert.ok(hours(result).some((h) => h < '15:00') && hours(result).some((h) => h > '15:00'), 'antes y después')
  assert.deepEqual(hours(result), [...hours(result)].sort(), 'en orden de hora')
  const slot = decodeSlot(result.huecos.find((h) => h.horaLocal === '15:00')!.slotId, ids.clinica, NOW)
  assert.ok(!('error' in slot))
  assert.equal(slot.startsAt.toISOString(), '2027-01-11T21:00:00.000Z')
})

test('franja tarde: solo horarios de 12:00 a 18:00, repartidos', async () => {
  const result = await ask('clinica', { hora: null, franja: 'tarde' })
  assert.equal(result.pedido?.hayEspacio, true)
  assert.ok(result.huecos.length > 1)
  assert.ok(hours(result).every((h) => h >= '12:00' && h < '18:00'), hours(result).join(', '))
  assert.equal(hours(result)[0], '12:00')
  assert.equal(hours(result).at(-1), '17:30')
})

test('sin preferencia: horarios repartidos en todo el día, no solo los primeros', async () => {
  const result = await ask('clinica')
  assert.equal(result.pedido, null)
  assert.equal(result.huecos.length, MAX_SLOTS_PER_DAY)
  assert.equal(hours(result)[0], '08:00')
  assert.equal(hours(result).at(-1), '17:30')
  assert.ok(hours(result).some((h) => h >= '12:00' && h < '17:30'), 'la tarde también aparece')
  assert.equal(result.horariosLibres, 20, '08:00 a 17:30 cada media hora')
})

test('con 2 profesionales un mismo horario cuenta una vez, y se asigna al que tiene menos citas', async () => {
  const all = await ask('clinica', { hora: '10:00', franja: null })
  const keys = all.huecos.map((h) => `${h.fechaLocal} ${h.horaLocal}`)
  assert.equal(new Set(keys).size, keys.length, 'sin horarios repetidos')
  assert.equal(all.horariosLibres, 20, 'no 40: los dos profesionales comparten horario')

  // Ana tiene una cita ese día (a las 08:00): los horarios libres de los dos van para Luis.
  const busy = await m.Appointment.create({ tenantId: ids.clinica, customerId, serviceId, staffId: staff.ana, startsAt: local('08:00'), endsAt: local('08:30'), price: '1.00' })
  const balanced = await ask('clinica', { hora: '10:00', franja: null })
  assert.ok(balanced.huecos.every((h) => h.profesional === 'Dr. Luis Vega'))
  // A las 08:00 solo Luis está libre: el horario sigue apareciendo (con él).
  const early = await ask('clinica', { hora: '08:00', franja: null })
  assert.equal(early.huecos.find((h) => h.horaLocal === '08:00')?.profesional, 'Dr. Luis Vega')
  await busy.destroy()

  // Pedir un profesional por nombre sigue filtrando por él.
  const ana = await ask('clinica', null, 'Ana')
  assert.ok(ana.huecos.length > 0 && ana.huecos.every((h) => h.profesional === 'Dra. Ana Mora'))
})

test('a una hora sin hueco devuelve los más cercanos antes y después, y lo dice', async () => {
  const rows = await busyBoth('14:30', '16:00')
  const result = await ask('clinica', { hora: '15:00', franja: null })
  assert.equal(result.pedido?.hayEspacio, false)
  assert.ok(!hours(result).includes('15:00'))
  assert.ok(hours(result).includes('14:00'), 'el más cercano antes')
  assert.ok(hours(result).includes('16:00'), 'el más cercano después')
  await Promise.all(rows.map((r) => r.destroy()))
})

test('franja sin espacio: lo dice y devuelve horarios de otras partes del día', async () => {
  const result = await ask('clinica', { hora: null, franja: 'noche' })
  assert.equal(result.pedido?.hayEspacio, false)
  assert.equal(result.huecos.length, MAX_SLOTS_PER_DAY)
  assert.equal(hours(result)[0], '08:00')
})

test('dos empresas sin mezcla: la hora pedida y los slotId son de cada una', async () => {
  const otra = await ask('otra', { hora: '15:00', franja: null })
  assert.deepEqual(hours(otra), ['15:00', '15:30'])
  const noche = await ask('noche', { hora: '15:00', franja: null })
  assert.equal(noche.pedido?.hayEspacio, false, 'el 15:00 de la otra empresa no cuenta aquí')
  assert.deepEqual(hours(noche), ['22:00', '22:30', '23:00', '23:30'])
  assert.ok('error' in decodeSlot(otra.huecos[0]!.slotId, ids.clinica, NOW), 'un slotId de otra empresa no sirve')
  // Por el puerto de datos, cada empresa ve lo suyo.
  const port = createAgentDataPort(ids.otra, { timezone: TZ })
  const viaPort = await port.availableSlots('Consulta general', DAY.from, DAY.to, null, { hora: '09:00', franja: null })
  assert.ok(viaPort.huecos.every((h) => h.horaLocal >= '15:00'))
})

test('el hueco de las 23:30 sigue saliendo y es el martes 05:30 UTC', async () => {
  for (const preference of [null, { hora: '23:30', franja: null }, { hora: null, franja: 'noche' as const }]) {
    const result = await ask('noche', preference)
    const last = result.huecos.find((h) => h.horaLocal === '23:30')
    assert.ok(last, `con ${JSON.stringify(preference)}`)
    assert.equal(last.fechaLocal, MONDAY)
    const slot = decodeSlot(last.slotId, ids.noche, NOW)
    assert.ok(!('error' in slot))
    assert.equal(slot.startsAt.toISOString(), '2027-01-12T05:30:00.000Z')
  }
})

test('spread y pickTimes: de punta a punta, con tope por día', () => {
  assert.deepEqual(spread([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], 6), [1, 3, 5, 7, 9, 11])
  assert.deepEqual(spread([1, 2, 3], 6), [1, 2, 3])
  const resource = { id: '1', name: 'X' }
  const free = ['2027-01-11', '2027-01-12'].flatMap((fecha, d) =>
    Array.from({ length: 20 }, (_, i) => ({ at: d * 1e8 + i, fecha, hora: `${String(8 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`, resource, load: 0 })))
  const { chosen, pedido } = pickTimes(free, { hora: '15:00', franja: null })
  assert.equal(chosen.length, 2 * MAX_SLOTS_PER_DAY)
  assert.deepEqual(chosen.filter((t) => t.hora === '15:00').map((t) => t.fecha), ['2027-01-11', '2027-01-12'], 'la misma hora en cada día')
  assert.deepEqual(pedido, { hora: '15:00', franja: null, hayEspacio: true })
  // La hora manda sobre la franja.
  assert.equal(pickTimes(free, { hora: '09:00', franja: 'tarde' }).pedido?.franja, null)
})
