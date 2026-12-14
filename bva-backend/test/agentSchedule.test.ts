import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { Sequelize } from 'sequelize'
import { workingLlm } from './support/workingLlm.js'

/**
 * Trabajo automático de los agentes: cada uno trabaja solo en su turno (hora local de la empresa), una
 * sola vez por turno, con licencia y módulos; hace lo que le toca con el resultado (PDF, borradores) y
 * no escribe a clientes salvo que la empresa lo encienda. Se puede apagar desde el panel.
 */

const folder = mkdtempSync(join(tmpdir(), 'bva-horario-'))
process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS ??= '4'
process.env.AGENTS_LLM_API_KEY = ''
process.env.FILES_DIR = folder

const { initModels } = await import('../src/models/index.js')
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')
const { signSessionToken } = await import('../src/utils/jwt.js')
const { setLlmClientForTests, syncAgentCatalog } = await import('../src/services/agentService.js')
const { seedSamples } = await import('../src/scripts/seedSamples.js')
const { dueSlot, nextSlot, AUTO_PLANS } = await import('../src/services/agentSchedule.js')
const { runAgentScheduleTick } = await import('../src/services/agentScheduler.js')

const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(sequelize)

type Who = 'owner' | 'viewer'
const auth = {} as Record<Who, string>
let server: Server
let baseUrl = ''
let tenantId = ''
let ownerId = ''

async function api(method: string, path: string, who: Who, body?: unknown) {
  const response = await fetch(`${baseUrl}/api${path}`, {
    method,
    headers: { 'content-type': 'application/json', origin: config.corsOrigins[0]!, cookie: auth[who] },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await response.text()
  return { status: response.status, body: text ? JSON.parse(text) : null }
}

const runsOf = async (code: string) => {
  const agent = await m.Agent.findOne({ where: { code } })
  return m.AgentRun.findAll({ where: { tenantId, agentId: agent!.id } })
}
const scheduleOf = (code: string) => m.AgentSchedule.findOne({ where: { tenantId, agentCode: code } })

before(async () => {
  await sequelize.sync({ force: true })
  await syncAgentCatalog()
  setLlmClientForTests(workingLlm)
  const tenant = await m.Tenant.create({ slug: 'cafe', name: 'Café Demo', status: 'active' })
  tenantId = String(tenant.id)
  const owner = await m.User.createUser({ tenantId, email: 'duena@cafe.cr', password: 'ClaveSegura2026', fullName: 'Dueña', role: 'owner' }, { rounds: 4 })
  const viewer = await m.User.createUser({ tenantId, email: 'visor@cafe.cr', password: 'ClaveSegura2026', fullName: 'Visor', role: 'viewer' }, { rounds: 4 })
  ownerId = String(owner.id)
  for (const moduleKey of ['crm', 'appointments', 'commerce', 'campaigns', 'ai_agents']) await m.TenantModule.create({ tenantId, moduleKey, enabled: true })
  await seedSamples(tenant, ['crm', 'appointments', 'commerce'])
  for (const code of ['inventario', 'cobros', 'redes']) {
    const agent = await m.Agent.findOne({ where: { code } })
    await m.AgentLicense.create({ tenantId, agentId: agent!.id, activeFrom: new Date(Date.now() - 1000) })
  }
  for (const [who, user] of [['owner', owner], ['viewer', viewer]] as const) {
    const session = await m.Session.start({ kind: 'user', subjectId: String(user.id), tenantId, ip: '127.0.0.1', userAgent: 'test' })
    auth[who] = `${config.session.cookieName}=${signSessionToken({ subjectId: String(user.id), sessionId: session.id, kind: 'user', tenantId, role: user.role }, session.expiresAt, config.jwt)}`
  }
  server = createApp().listen(0)
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

after(async () => {
  setLlmClientForTests(null)
  server.close()
  await sequelize.close()
  rmSync(folder, { recursive: true, force: true })
})

test('los turnos son en hora de la empresa: inventario de lunes a sábado a las 7:00 de Costa Rica', () => {
  const slot = AUTO_PLANS.inventario!.slot
  // Lunes 4 de enero de 2027, 7:05 en Costa Rica (13:05 UTC).
  assert.equal(dueSlot(slot, 'America/Costa_Rica', new Date('2027-01-04T13:05:00Z'))?.toISOString(), '2027-01-04T13:00:00.000Z')
  assert.equal(dueSlot(slot, 'America/Costa_Rica', new Date('2027-01-04T12:55:00Z')), null, 'todavía no es la hora')
  assert.equal(dueSlot(slot, 'America/Costa_Rica', new Date('2027-01-03T13:05:00Z')), null, 'el domingo no trabaja')
  assert.equal(nextSlot(slot, 'America/Costa_Rica', new Date('2027-01-02T14:00:00Z'))?.toISOString(), '2027-01-04T13:00:00.000Z', 'del sábado tarde salta al lunes')
  // El cierre contable es el día 1 del mes.
  assert.equal(nextSlot(AUTO_PLANS.contable!.slot, 'America/Costa_Rica', new Date('2027-01-04T00:00:00Z'))?.toISOString(), '2027-02-01T14:00:00.000Z')
})

test('el panel lista el horario de cada agente con licencia y solo owner o admin lo cambian', async () => {
  const list = await api('GET', '/agent-schedules', 'viewer')
  assert.equal(list.status, 200)
  assert.deepEqual(list.body.schedules.map((s: { code: string }) => s.code).sort(), ['cobros', 'inventario', 'redes'])
  const cobros = list.body.schedules.find((s: { code: string }) => s.code === 'cobros')
  assert.equal(cobros.enabled, true, 'encendido de entrada')
  assert.equal(cobros.autoSend, false, 'el envío automático por WhatsApp empieza apagado')
  assert.equal(cobros.canAutoSend, true)
  assert.ok(cobros.nextRunAt)
  assert.equal((await api('PATCH', '/agent-schedules/cobros', 'viewer', { enabled: false })).status, 403)
  assert.equal((await api('PATCH', '/agent-schedules/inventario', 'owner', { autoSend: true })).status, 409, 'inventario no envía WhatsApp')
  assert.equal((await api('PATCH', '/agent-schedules/citas', 'owner', { enabled: true })).status, 404, 'sin licencia de citas')
  for (const code of ['inventario', 'cobros', 'redes']) assert.equal((await api('PATCH', `/agent-schedules/${code}`, 'owner', { enabled: true })).status, 200)
})

test('en su turno el agente trabaja solo, una sola vez, y lo anota', async () => {
  assert.equal(await runAgentScheduleTick(new Date('2027-01-04T13:05:00Z')), 1)
  const runs = await runsOf('inventario')
  assert.equal(runs.length, 1)
  assert.equal(runs[0]!.trigger, 'schedule')
  assert.equal(runs[0]!.userId, null)
  const schedule = await scheduleOf('inventario')
  assert.equal(schedule!.lastStatus, 'ok')
  assert.equal(String(schedule!.lastRunId), String(runs[0]!.id))
  assert.match(String(schedule!.lastNote), /reposición|reponer/)
  assert.equal(await runAgentScheduleTick(new Date('2027-01-04T13:10:00Z')), 0, 'el mismo turno no se repite')
})

test('los recordatorios quedan listos: con el envío automático apagado no se escribe a nadie', async () => {
  assert.equal(await runAgentScheduleTick(new Date('2027-01-04T14:35:00Z')), 1)
  const [run] = await runsOf('cobros')
  assert.ok(run)
  assert.match(String((await scheduleOf('cobros'))!.lastNote), /listo/)
  assert.equal(await m.AgentRunAction.count({ where: { runId: run.id, action: 'whatsapp' } }), 0)
})

test('apagado no trabaja; encendido deja los borradores en Redes sociales firmados por la dueña', async () => {
  assert.equal((await api('PATCH', '/agent-schedules/redes', 'owner', { enabled: false })).status, 200)
  await runAgentScheduleTick(new Date('2027-01-08T20:05:00Z'))
  assert.equal((await runsOf('redes')).length, 0)

  assert.equal((await api('PATCH', '/agent-schedules/redes', 'owner', { enabled: true })).status, 200)
  const before = await m.SocialPost.count({ where: { tenantId } })
  await runAgentScheduleTick(new Date('2027-01-15T20:05:00Z'))
  assert.equal((await runsOf('redes')).length, 1, String((await scheduleOf('redes'))!.lastNote))
  const drafts = await m.SocialPost.findAll({ where: { tenantId, status: 'draft' }, order: [['id', 'DESC']] })
  assert.ok((await m.SocialPost.count({ where: { tenantId } })) > before)
  assert.equal(String(drafts[0]!.createdBy), ownerId)
  assert.match(String((await scheduleOf('redes'))!.lastNote), /borrador/)
})

test('un turno perdido hace horas no se recupera: espera al siguiente', async () => {
  const before = (await runsOf('inventario')).length
  await runAgentScheduleTick(new Date('2027-01-16T17:05:00Z'))
  assert.equal((await runsOf('inventario')).length, before)
  assert.equal((await scheduleOf('inventario'))!.lastStatus, 'skipped')
})

test('Inicio muestra lo que hicieron hoy los agentes', async () => {
  await (await scheduleOf('cobros'))!.update({ lastSlot: new Date(), lastStatus: 'ok', lastNote: 'Dejó 1 mensaje listo para enviar por WhatsApp.' })
  const { status, body } = await api('GET', '/agent-schedules/activity', 'owner')
  assert.equal(status, 200)
  assert.deepEqual(body.activity.map((a: { code: string }) => a.code), ['cobros'])
  assert.match(body.activity[0].note, /listo/)
})
