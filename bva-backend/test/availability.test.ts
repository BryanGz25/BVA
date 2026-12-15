import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { Sequelize } from 'sequelize'
import { runAgent, findAgent, type ChatRequest, type LlmClient } from 'bva-agents'

process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS ??= '4'
process.env.AGENTS_LLM_API_KEY = ''

const { initModels } = await import('../src/models/index.js')
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')
const { signSessionToken } = await import('../src/utils/jwt.js')
const { agendaReady, availableSlots, decodeSlot, encodeSlot } = await import('../src/services/availability.js')
const { createAgentDataPort } = await import('../src/services/agentDataPort.js')
const { wahaTools } = await import('../src/services/wahaService.js')

/**
 * Paso 5a: horario de atención y huecos libres. Todo en hora local de cada empresa; el slotId es
 * de una empresa y vence. Sin horario (o sin el módulo de citas) la herramienta no existe.
 */

const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(sequelize)

/** Lunes 11 de enero de 2027; «ahora» es el domingo anterior al mediodía UTC. */
const MONDAY = '2027-01-11'
const NOW = new Date('2027-01-10T12:00:00.000Z')
const ids: Record<'cr' | 'ny' | 'otra', string> = { cr: '', ny: '', otra: '' }
const services: Record<string, string> = {}
let server: Server
let baseUrl = ''
let ownerCookie = ''

before(async () => {
  await sequelize.sync({ force: true })
  const cr = await m.Tenant.create({ slug: 'clinica-cr', name: 'Clínica CR', status: 'active', timezone: 'America/Costa_Rica' })
  const ny = await m.Tenant.create({ slug: 'clinica-ny', name: 'Clínica NY', status: 'active', timezone: 'America/New_York' })
  const otra = await m.Tenant.create({ slug: 'otra-cr', name: 'Otra', status: 'active', timezone: 'America/Costa_Rica' })
  Object.assign(ids, { cr: String(cr.id), ny: String(ny.id), otra: String(otra.id) })
  for (const t of [cr, ny, otra]) await m.TenantModule.create({ tenantId: t.id, moduleKey: 'appointments', enabled: true })
  services.cr = String((await m.Service.create({ tenantId: cr.id, name: 'Limpieza dental', durationMin: 30, price: '25000.00' })).id)
  services.crLong = String((await m.Service.create({ tenantId: cr.id, name: 'Ortodoncia completa', durationMin: 150, price: '90000.00' })).id)
  services.ny = String((await m.Service.create({ tenantId: ny.id, name: 'Limpieza dental', durationMin: 30, price: '80.00' })).id)
  await m.Service.create({ tenantId: otra.id, name: 'Limpieza dental', durationMin: 30, price: '20000.00' })

  // Costa Rica: el lunes de 22:00 a 24:00 (el hueco de las 23:30 es el martes 05:30 UTC).
  await m.BusinessHours.create({ tenantId: cr.id, weekday: 1, opensAt: '22:00', closesAt: '24:00' })
  // Nueva York: el lunes de 09:00 a 10:00, hora de Nueva York (UTC−5 en enero).
  await m.BusinessHours.create({ tenantId: ny.id, weekday: 1, opensAt: '09:00', closesAt: '10:00' })
  // La otra empresa abre todo el día: si se mezclaran datos, aparecerían sus huecos.
  await m.BusinessHours.create({ tenantId: otra.id, weekday: 1, opensAt: '00:00', closesAt: '24:00' })

  const today = new Date().toISOString().slice(0, 10)
  const nextMonth = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10)
  await m.Subscription.create({ tenantId: cr.id, plan: 'starter', status: 'active', price: '0', currentPeriodStart: today, currentPeriodEnd: nextMonth })
  const owner = await m.User.createUser({ tenantId: ids.cr, email: 'duena@cr.cr', password: 'ClaveSegura2026', fullName: 'Dueña', role: 'owner' }, { rounds: 4 })
  const session = await m.Session.start({ kind: 'user', subjectId: String(owner.id), tenantId: ids.cr, ip: '127.0.0.1', userAgent: 'test' })
  ownerCookie = `${config.session.cookieName}=${signSessionToken({ subjectId: String(owner.id), sessionId: session.id, kind: 'user', tenantId: ids.cr, role: 'owner' }, session.expiresAt, config.jwt)}`
  server = createApp().listen(0)
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

after(async () => {
  server.close()
  await sequelize.close()
})

const dayRange = (tz: 'cr' | 'ny') => {
  const offset = tz === 'cr' ? 6 : 5
  const from = new Date(`${MONDAY}T${String(offset).padStart(2, '0')}:00:00.000Z`)
  return { from, to: new Date(from.getTime() + 24 * 3600_000) }
}
const slotsOf = async (tz: 'cr' | 'ny' | 'otra', service = 'Limpieza dental') => {
  const zone = tz === 'ny' ? 'America/New_York' : 'America/Costa_Rica'
  const { from, to } = dayRange(tz === 'ny' ? 'ny' : 'cr')
  return availableSlots(ids[tz], zone, service, from, to, null, NOW)
}

test('Costa Rica: huecos en hora local, incluido el de las 23:30 (otro día en UTC)', async () => {
  const result = await slotsOf('cr')
  assert.equal(result.servicio, 'Limpieza dental')
  assert.deepEqual(result.huecos.map((h) => [h.fechaLocal, h.horaLocal]), [[MONDAY, '22:00'], [MONDAY, '22:30'], [MONDAY, '23:00'], [MONDAY, '23:30']])
  const last = decodeSlot(result.huecos.at(-1)!.slotId, ids.cr, NOW)
  assert.ok(!('error' in last))
  assert.equal(last.startsAt.toISOString(), '2027-01-12T05:30:00.000Z')
  assert.equal(last.serviceId, services.cr)
})

test('otra zona horaria: Nueva York abre a las 09:00 de allá (14:00 UTC)', async () => {
  const result = await slotsOf('ny')
  assert.deepEqual(result.huecos.map((h) => h.horaLocal), ['09:00', '09:30'])
  const first = decodeSlot(result.huecos[0]!.slotId, ids.ny, NOW)
  assert.ok(!('error' in first))
  assert.equal(first.startsAt.toISOString(), '2027-01-11T14:00:00.000Z')
})

test('dos empresas sin mezcla: cada una ve su horario y sus citas, y el slotId no sirve en otra', async () => {
  const cr = await slotsOf('cr')
  const otra = await slotsOf('otra')
  assert.equal(cr.huecos.length, 4, 'la otra empresa abre todo el día; aquí no aparece')
  assert.equal(otra.huecos.length, 6, 'tope por día')
  assert.deepEqual(decodeSlot(cr.huecos[0]!.slotId, ids.otra, NOW), { error: 'Ese hueco no existe: consulta disponibilidad de nuevo' })
  // Una cita de la otra empresa a las 22:00 no ocupa la agenda de esta.
  const customer = await m.Customer.create({ tenantId: ids.otra, fullName: 'Cliente de otra', source: 'web' })
  const otraService = await m.Service.findOne({ where: { tenantId: ids.otra } })
  await m.Appointment.create({ tenantId: ids.otra, customerId: customer.id, serviceId: otraService!.id, startsAt: new Date('2027-01-12T04:00:00.000Z'), endsAt: new Date('2027-01-12T04:30:00.000Z'), price: '1.00' })
  assert.equal((await slotsOf('cr')).huecos.length, 4)
})

test('las citas existentes ocupan huecos; las canceladas no', async () => {
  const customer = await m.Customer.create({ tenantId: ids.cr, fullName: 'Laura', source: 'web' })
  const busy = await m.Appointment.create({ tenantId: ids.cr, customerId: customer.id, serviceId: services.cr!, startsAt: new Date('2027-01-12T04:30:00.000Z'), endsAt: new Date('2027-01-12T05:00:00.000Z'), price: '1.00' })
  assert.deepEqual((await slotsOf('cr')).huecos.map((h) => h.horaLocal), ['22:00', '23:00', '23:30'])
  await busy.update({ status: 'cancelled' })
  assert.equal((await slotsOf('cr')).huecos.length, 4)
})

test('un servicio más largo que la franja no tiene huecos', async () => {
  const long = await slotsOf('cr', 'Ortodoncia completa')
  assert.equal(long.duracionMin, 150)
  assert.deepEqual(long.huecos, [], '150 minutos no caben de 22:00 a 24:00')
})

test('cierre por fecha: ese día no hay huecos', async () => {
  const closure = await m.BusinessClosure.create({ tenantId: ids.cr, fromDate: MONDAY, toDate: MONDAY, reason: 'Feriado' })
  assert.equal((await slotsOf('cr')).huecos.length, 0)
  await closure.destroy()
})

test('slotId: vence, y una firma alterada no sirve', async () => {
  const slot = encodeSlot({ tenantId: ids.cr, serviceId: services.cr!, staffId: null, startsAt: new Date('2027-01-12T04:00:00.000Z') }, NOW)
  assert.ok(!('error' in decodeSlot(slot, ids.cr, new Date(NOW.getTime() + 14 * 60_000))))
  assert.deepEqual(decodeSlot(slot, ids.cr, new Date(NOW.getTime() + 16 * 60_000)), { error: 'Ese hueco ya venció: consulta disponibilidad de nuevo' })
  const [payload] = slot.split('.')
  assert.ok('error' in decodeSlot(`${payload!.replace(/-\w+-/, '-zz-')}.${slot.split('.')[1]}`, ids.cr, NOW))
})

test('sin horario o sin módulo de citas, la herramienta disponibilidad no aparece', async () => {
  const sinHorario = await m.Tenant.create({ slug: 'sin-horario', name: 'Sin horario', status: 'active' })
  assert.equal(await agendaReady(sinHorario.id, ['appointments']), false)
  assert.equal(await agendaReady(ids.cr, ['crm']), false, 'sin el módulo de citas')
  assert.equal(await agendaReady(ids.cr, ['appointments']), true)
  assert.ok(!wahaTools(['crm', 'appointments']).includes('disponibilidad'))
  assert.ok(wahaTools(['crm', 'appointments'], 'atencion', { agenda: true }).includes('disponibilidad'))

  // En una ejecución: sin la capacidad «agenda», la IA no recibe la herramienta.
  const seen: string[][] = []
  const llm: LlmClient = {
    async chat(request: ChatRequest) {
      seen.push((request.tools ?? []).map((t) => t.function.name))
      const output = { respuesta: 'Una persona le confirma.', intencion: 'consulta', escalar: false, motivoEscalamiento: null, prospectoId: null }
      return { message: { content: null, tool_calls: [{ id: 'x', type: 'function', function: { name: 'entregar_resultado', arguments: JSON.stringify(output) } }] }, usage: { promptTokens: 1, completionTokens: 1, cacheHitTokens: 0 } }
    },
  }
  const atencion = findAgent('atencion')!
  const input = atencion.parseInput({ mensaje: 'Hola', canal: 'web' })
  const ctx = { tenantId: ids.cr, tenantName: 'CR', currency: 'CRC', timezone: 'America/Costa_Rica', now: NOW, data: createAgentDataPort(ids.cr) }
  await runAgent(atencion, input, ctx, llm)
  await runAgent(atencion, input, { ...ctx, capabilities: { agenda: true } }, llm)
  assert.ok(!seen[0]!.includes('disponibilidad'))
  assert.ok(seen[1]!.includes('disponibilidad'))
})

test('panel: guarda el horario con validaciones y los cierres; otra empresa no los ve', async () => {
  const call = (method: string, path: string, body?: unknown) =>
    fetch(`${baseUrl}/api${path}`, { method, headers: { 'content-type': 'application/json', cookie: ownerCookie, origin: config.corsOrigins[0]! }, body: body === undefined ? undefined : JSON.stringify(body) })
  assert.equal((await call('PUT', '/agenda/hours', { days: [{ weekday: 1, opensAt: '10:00', closesAt: '09:00' }] })).status, 400)
  assert.equal((await call('PUT', '/agenda/hours', { days: [{ weekday: 1, opensAt: '08:00', closesAt: '12:00' }, { weekday: 1, opensAt: '11:00', closesAt: '13:00' }] })).status, 400, 'traslape')
  assert.equal((await call('PUT', '/agenda/hours', { days: [{ weekday: 7, opensAt: '08:00', closesAt: '12:00' }] })).status, 400)
  const ok = await call('PUT', '/agenda/hours', { days: [{ weekday: 1, opensAt: '22:00', closesAt: '24:00' }, { weekday: 2, opensAt: '08:00', closesAt: '12:00' }] })
  assert.equal(ok.status, 200)
  assert.equal(((await ok.json()) as { hours: unknown[] }).hours.length, 2)
  assert.equal((await call('POST', '/agenda/closures', { fromDate: '2027-01-20', toDate: '2027-01-19' })).status, 400)
  const closure = await call('POST', '/agenda/closures', { fromDate: '2027-01-20', toDate: '2027-01-21', reason: 'Inventario' })
  assert.equal(closure.status, 201)
  const view = (await (await call('GET', '/agenda/hours')).json()) as { configured: boolean; hours: unknown[]; closures: Array<{ id: string }> }
  assert.equal(view.configured, true)
  assert.equal(view.hours.length, 2)
  assert.equal(view.closures.length, 1)
  assert.equal(await m.BusinessHours.count({ where: { tenantId: ids.otra } }), 1, 'la otra empresa conserva su horario')
  assert.equal((await call('DELETE', `/agenda/closures/${view.closures[0]!.id}`)).status, 204)
})
