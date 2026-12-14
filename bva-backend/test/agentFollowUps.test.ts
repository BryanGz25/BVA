import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { Sequelize } from 'sequelize'

/**
 * Ciclo cerrado de los agentes que le escriben a clientes: cada WhatsApp deja un seguimiento; el «sí» o
 * «no» del cliente cambia la cita solo; el pago de la cuenta se cuenta como recuperado; a la cuenta que
 * no paga le toca otro recordatorio. El resultado del mes sale de ahí.
 */

process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS ??= '4'
process.env.AGENTS_LLM_API_KEY = ''

const { initModels } = await import('../src/models/index.js')
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')
const { signSessionToken } = await import('../src/utils/jwt.js')
const { syncAgentCatalog } = await import('../src/services/agentService.js')
const { seedSamples } = await import('../src/scripts/seedSamples.js')
const { replyIntent, answerAppointmentReply, resolveFollowUps, reminderDue } = await import('../src/services/agentFollowUps.js')

const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(sequelize)

type Who = 'owner' | 'viewer'
const auth = {} as Record<Who, string>
let server: Server
let baseUrl = ''
let tenantId = ''
let ownerId = ''
const DAY_MS = 86_400_000

async function api(method: string, path: string, who: Who, body?: unknown) {
  const response = await fetch(`${baseUrl}/api${path}`, {
    method,
    headers: { 'content-type': 'application/json', origin: config.corsOrigins[0]!, cookie: auth[who] },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await response.text()
  return { status: response.status, body: text ? JSON.parse(text) : null }
}

async function runOf(code: string, output: Record<string, unknown>) {
  const agent = await m.Agent.findOne({ where: { code } })
  const run = await m.AgentRun.create({ tenantId, agentId: agent!.id, userId: ownerId, trigger: 'user', inputSummary: 'prueba', result: 'ok', output, steps: 1, promptTokens: 1, completionTokens: 1, durationMs: 1 })
  return String(run.id)
}

/** Una cita nueva de mañana para el cliente con teléfono de la demo. */
async function tomorrowAppointment() {
  const customer = await m.Customer.findOne({ where: { tenantId, phone: '+50680000002' } })
  const service = await m.Service.findOne({ where: { tenantId } })
  const startsAt = new Date(Date.now() + DAY_MS)
  return m.Appointment.create({ tenantId, customerId: customer!.id, serviceId: service!.id, startsAt, endsAt: new Date(startsAt.getTime() + 3600_000), price: '25000.00', status: 'scheduled' })
}

async function sendConfirmation(appointmentId: unknown) {
  const runId = await runOf('citas', { mensajes: [{ citaId: String(appointmentId), cliente: 'José Pérez Mora', telefono: '+50680000002', mensaje: 'Hola José, ¿confirma su cita de mañana?' }], sinContacto: [] })
  const sent = await api('POST', `/agent-runs/${runId}/actions`, 'owner', { action: 'whatsapp', item: '0' })
  assert.equal(sent.status, 201, JSON.stringify(sent.body))
}

before(async () => {
  await sequelize.sync({ force: true })
  await syncAgentCatalog()
  const tenant = await m.Tenant.create({ slug: 'clinica', name: 'Clínica Sonrisa', status: 'active' })
  tenantId = String(tenant.id)
  for (const moduleKey of ['crm', 'appointments', 'commerce', 'ai_agents']) await m.TenantModule.create({ tenantId, moduleKey, enabled: true })
  await seedSamples(tenant, ['crm', 'appointments', 'commerce'])
  for (const code of ['citas', 'cobros']) {
    const agent = await m.Agent.findOne({ where: { code } })
    await m.AgentLicense.create({ tenantId, agentId: agent!.id, activeFrom: new Date(Date.now() - 1000) })
  }
  const owner = await m.User.createUser({ tenantId, email: 'duena@clinica.cr', password: 'ClaveSegura2026', fullName: 'Dueña', role: 'owner' }, { rounds: 4 })
  const viewer = await m.User.createUser({ tenantId, email: 'visor@clinica.cr', password: 'ClaveSegura2026', fullName: 'Visor', role: 'viewer' }, { rounds: 4 })
  ownerId = String(owner.id)
  for (const [who, user] of [['owner', owner], ['viewer', viewer]] as const) {
    const session = await m.Session.start({ kind: 'user', subjectId: String(user.id), tenantId, ip: '127.0.0.1', userAgent: 'test' })
    auth[who] = `${config.session.cookieName}=${signSessionToken({ subjectId: String(user.id), sessionId: session.id, kind: 'user', tenantId, role: user.role }, session.expiresAt, config.jwt)}`
  }
  server = createApp().listen(0)
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

after(async () => {
  server.close()
  await sequelize.close()
})

test('entiende «sí» y «no» como se escriben en WhatsApp, y nada más', () => {
  for (const yes of ['Sí', 'si confirmo', 'Claro!', 'ok', 'Confirmado 👍', 'Ahí estaré']) assert.equal(replyIntent(yes), 'yes', yes)
  for (const no of ['No', 'no puedo, lo siento', 'Cancelar', 'cancelo la cita']) assert.equal(replyIntent(no), 'no', no)
  for (const other of ['¿A qué hora era?', 'Hola', 'Sinpe enviado', '', 'si pero quería preguntar algo larguísimo sobre el precio del tratamiento y la forma de pago']) {
    assert.equal(replyIntent(other), null, other)
  }
})

test('cita: el «sí» del cliente la confirma sola y cuenta en el resultado del mes', async () => {
  const appointment = await tomorrowAppointment()
  await sendConfirmation(appointment.id)
  const followUp = await m.AgentFollowUp.findOne({ where: { tenantId, entityType: 'appointment', entityId: appointment.id } })
  assert.equal(followUp!.status, 'waiting')
  assert.equal(followUp!.chatId, '50680000002@c.us')

  assert.equal(await answerAppointmentReply(tenantId, '50699999999@c.us', 'sí'), null, 'otro chat no toca la cita')
  const reply = await answerAppointmentReply(tenantId, '50680000002@c.us', 'Sí, confirmo')
  assert.equal(reply?.status, 'confirmed')
  assert.match(reply!.text, /confirmada/)
  assert.equal((await appointment.reload()).status, 'confirmed')
  assert.equal(await answerAppointmentReply(tenantId, '50680000002@c.us', 'sí'), null, 'una segunda respuesta ya no hace nada')

  const { body } = await api('GET', '/agent-results/citas', 'viewer')
  assert.equal(body.metrics.find((x: { key: string }) => x.key === 'confirmed').value, 1)
})

test('cita sin respuesta: queda en «Pendiente de usted» y la persona anota que canceló', async () => {
  const appointment = await tomorrowAppointment()
  await sendConfirmation(appointment.id)
  const { body } = await api('GET', '/agent-results/citas', 'owner')
  const item = body.pending.find((p: { customerName: string; at: string }) => new Date(p.at).getTime() === appointment.startsAt.getTime())
  assert.ok(item)
  assert.equal(item.kind, 'confirm')
  assert.equal(item.phone, '+50680000002')
  assert.equal((await api('POST', `/agent-follow-ups/${item.id}/outcome`, 'viewer', { outcome: 'no' })).status, 403)
  assert.equal((await api('POST', `/agent-follow-ups/${item.id}/outcome`, 'owner', { outcome: 'quizas' })).status, 400)
  assert.equal((await api('POST', `/agent-follow-ups/${item.id}/outcome`, 'owner', { outcome: 'no' })).status, 204)
  assert.equal((await appointment.reload()).status, 'cancelled')
  const after = await api('GET', '/agent-results/citas', 'owner')
  assert.equal(after.body.metrics.find((x: { key: string }) => x.key === 'cancelledEarly').value, 1)
})

test('cobro: lo pagado después del recordatorio es lo recuperado; sin pago, toca otro recordatorio', async () => {
  const account = await m.Receivable.findOne({ where: { tenantId, status: { [(await import('sequelize')).Op.ne]: 'paid' } }, include: [{ model: m.Customer }] })
  assert.ok(account, 'la demo trae una cuenta por cobrar abierta')
  const runId = await runOf('cobros', { recordatorios: [{ cuentaId: String(account.id), cliente: 'José Pérez Mora', canal: 'whatsapp', tono: 'amable', mensaje: 'Hola José, tiene un saldo pendiente.' }], totalVencidoCRC: 0, totalesPorMoneda: [], avisos: [] })
  assert.equal((await api('POST', `/agent-runs/${runId}/actions`, 'owner', { action: 'whatsapp', item: '0' })).status, 201)
  const followUp = await m.AgentFollowUp.findOne({ where: { tenantId, entityType: 'receivable', entityId: account.id } })
  assert.equal(followUp!.baseline, account.paidAmount)

  // A los 3 días sin pago le toca el segundo recordatorio: aparece pendiente y se manda con enlace (no hay chat).
  await followUp!.update({ lastSentAt: new Date(Date.now() - 3.5 * DAY_MS) })
  assert.ok(reminderDue(followUp!, new Date()))
  const pending = await api('GET', '/agent-results/cobros', 'owner')
  const item = pending.body.pending.find((p: { id: string }) => p.id === String(followUp!.id))
  assert.ok(item)
  assert.equal((await api('POST', `/agent-follow-ups/${item.id}/remind`, 'viewer')).status, 403)
  const remind = await api('POST', `/agent-follow-ups/${item.id}/remind`, 'owner')
  assert.equal(remind.status, 201)
  assert.equal(remind.body.mode, 'link')
  assert.match(remind.body.url, /^https:\/\/wa\.me\/506\d{8}\?text=Hola/)
  assert.equal((await followUp!.reload()).attempts, 2)
  assert.equal((await api('POST', `/agent-follow-ups/${item.id}/remind`, 'owner')).status, 409, 'el mismo día no se repite')

  // El cliente paga todo: la cuenta queda como recuperada por el agente.
  await account.update({ paidAmount: account.amount, status: 'paid' })
  await resolveFollowUps(new Date(), tenantId)
  await followUp!.reload()
  assert.equal(followUp!.status, 'won')
  assert.equal(Number(followUp!.value), Number(account.amount) - Number(followUp!.baseline))
  const { body } = await api('GET', '/agent-results/cobros', 'owner')
  const recovered = body.metrics.find((x: { key: string }) => x.key === 'recovered')
  assert.equal(recovered.value, Number(followUp!.value))
  assert.equal(body.metrics.find((x: { key: string }) => x.key === 'paid').value, 1)
})

test('un agente sin licencia o sin resultado medible no muestra cifras', async () => {
  assert.deepEqual((await api('GET', '/agent-results/ventas', 'owner')).body, { metrics: [], pending: [] })
  assert.deepEqual((await api('GET', '/agent-results/redes', 'owner')).body, { metrics: [], pending: [] })
})
