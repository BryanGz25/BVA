import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { Sequelize, Transaction } from 'sequelize'
import type { ChatRequest, LlmClient, LlmResponse } from 'bva-agents'

process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS ??= '4'
process.env.AGENTS_LLM_API_KEY = ''
process.env.WAHA_WEBHOOK_SECRET = 'clave-hmac-de-waha-para-las-pruebas-agenda'
process.env.WAHA_BASE_URL = 'http://waha:3000'
process.env.WAHA_API_KEY = 'clave-api'

const { initModels } = await import('../src/models/index.js')
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')
const { signSessionToken } = await import('../src/utils/jwt.js')
const { WAHA_BOOKED_NOTE, WAHA_EXPIRED_NOTE } = await import('bva-agents')
const { availableSlots } = await import('../src/services/availability.js')
const { bookAppointment, cancelAppointment, rescheduleAppointment, validName, BOT_CUSTOMER_NOTE } = await import('../src/services/agendaBooking.js')
const { expireApprovals } = await import('../src/services/agendaApprovals.js')
const { createAgentDataPort } = await import('../src/services/agentDataPort.js')
const { answerAppointmentReply } = await import('../src/services/agentFollowUps.js')
const { processWahaMessage, wahaTools } = await import('../src/services/wahaService.js')
const { setChatSenderForTests } = await import('../src/services/wahaChats.js')
const { setLlmClientForTests, syncAgentCatalog } = await import('../src/services/agentService.js')

/**
 * Paso 5b: la IA agenda, mueve y cancela. Base SQLite en archivo con transacciones IMMEDIATE (cada
 * una con su conexión, como en MySQL), así la prueba de dos reservas simultáneas es real.
 */
const folder = mkdtempSync(join(tmpdir(), 'bva-agenda-'))
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: join(folder, 'agenda.sqlite'),
  logging: false,
  transactionType: Transaction.TYPES.IMMEDIATE,
  retry: { max: 30, match: [/SQLITE_BUSY/] },
})
const m = initModels(sequelize)
const TZ = 'America/Costa_Rica'
const SESSION = 'bva-agenda'
const waha = config.waha!

const sent: { session: string; chatId: string; text: string }[] = []
const sender = {
  async sendText(target: { session: string; chatId: string; text: string }) {
    sent.push(target)
    return { id: `true_${target.chatId}_${sent.length}` }
  },
}
setChatSenderForTests(sender)

let server: Server
let baseUrl = ''
let ownerCookie = ''
let tenantId = ''
let serviceId = ''
let phoneSeq = 0
const nextPhone = () => `+5068870${String(++phoneSeq).padStart(4, '0')}`
const chatOf = (phone: string) => `${phone.slice(1)}@c.us`

before(async () => {
  await sequelize.sync({ force: true })
  await syncAgentCatalog()
  const tenant = await m.Tenant.create({ slug: 'clinica-agenda', name: 'Clínica Agenda', status: 'active', timezone: TZ })
  tenantId = String(tenant.id)
  for (const key of ['appointments', 'crm', 'ai_agents']) await m.TenantModule.create({ tenantId, moduleKey: key, enabled: true })
  const agent = await m.Agent.findOne({ where: { code: 'atencion' } })
  await m.AgentLicense.create({ tenantId, agentId: agent!.id, activeFrom: new Date(Date.now() - 1000) })
  await m.WahaSession.create({ tenantId, session: SESSION, enabled: true })
  serviceId = String((await m.Service.create({ tenantId, name: 'Limpieza dental', durationMin: 30, price: '25000.00' })).id)
  // Abierto todo el día, todos los días: siempre hay huecos a partir de «ahora».
  for (let weekday = 0; weekday < 7; weekday++) await m.BusinessHours.create({ tenantId, weekday, opensAt: '00:00', closesAt: '24:00' })

  const today = new Date().toISOString().slice(0, 10)
  const nextMonth = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10)
  await m.Subscription.create({ tenantId, plan: 'starter', status: 'active', price: '0', currentPeriodStart: today, currentPeriodEnd: nextMonth })
  const owner = await m.User.createUser({ tenantId, email: 'duena@agenda.cr', password: 'ClaveSegura2026', fullName: 'Dueña', role: 'owner' }, { rounds: 4 })
  const session = await m.Session.start({ kind: 'user', subjectId: String(owner.id), tenantId, ip: '127.0.0.1', userAgent: 'test' })
  ownerCookie = `${config.session.cookieName}=${signSessionToken({ subjectId: String(owner.id), sessionId: session.id, kind: 'user', tenantId, role: 'owner' }, session.expiresAt, config.jwt)}`
  server = createApp().listen(0)
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

after(async () => {
  setChatSenderForTests(null)
  setLlmClientForTests(null)
  server.close()
  await sequelize.close()
})

async function api(method: string, path: string, body?: unknown) {
  const response = await fetch(`${baseUrl}/api${path}`, {
    method,
    headers: { cookie: ownerCookie, origin: 'http://localhost:5173', 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return { status: response.status, body: (response.status === 204 ? null : await response.json()) as any }
}

/** Huecos libres desde `hoursAhead` horas, en una ventana de 6 horas. */
async function slots(hoursAhead: number, now = new Date()) {
  const from = new Date(now.getTime() + hoursAhead * 3_600_000)
  return (await availableSlots(tenantId, TZ, 'Limpieza dental', from, new Date(from.getTime() + 6 * 3_600_000), null, now)).huecos
}

/** Un chat de WhatsApp con un mensaje del cliente (para los avisos). */
async function chatWith(phone: string, text = 'Hola') {
  return m.WahaMessage.create({ tenantId, session: SESSION, messageId: `in-${phone}-${Date.now()}-${Math.random()}`, chatId: chatOf(phone), text, direction: 'in', status: 'sent' })
}

test('agenda con el número verificado: crea al cliente con la nota del bot y luego lo reutiliza', async () => {
  const phone = nextPhone()
  const [first, second] = await slots(30)
  const booked = await bookAppointment(tenantId, TZ, { slotId: first!.slotId, phone, name: 'María Pérez', notes: 'Limpieza' })
  assert.equal(booked.horaLocal, first!.horaLocal)
  assert.equal(booked.fechaLocal, first!.fechaLocal)
  assert.equal(booked.porAprobar, false)
  const customer = await m.Customer.findOne({ where: { tenantId, phone } })
  assert.equal(customer!.fullName, 'María Pérez')
  assert.equal(customer!.source, 'whatsapp')
  assert.equal(customer!.notes, BOT_CUSTOMER_NOTE)
  const appointment = await m.Appointment.findByPk(booked.citaId)
  assert.equal(appointment!.bookedVia, 'whatsapp')
  assert.equal(appointment!.approvalUntil, null)

  // Mismo número escrito distinto en la ficha: es el mismo cliente (no se crea otro ni hace falta el nombre).
  await customer!.update({ phone: '8870-' + phone.slice(-4) })
  await bookAppointment(tenantId, TZ, { slotId: second!.slotId, phone, name: null, notes: null })
  assert.equal(await m.Customer.count({ where: { tenantId, fullName: 'María Pérez' } }), 1)

  // Tope: 2 citas futuras para un cliente creado por el bot.
  const third = (await slots(40))[0]!
  await assert.rejects(bookAppointment(tenantId, TZ, { slotId: third.slotId, phone, name: null, notes: null }), /ya tiene 2 citas/)
  // El hueco ocupado ya no aparece en la disponibilidad.
  assert.ok(!(await slots(30)).some((s) => s.fechaLocal === first!.fechaLocal && s.horaLocal === first!.horaLocal))
})

test('nombre: obligatorio para alguien nuevo y sin enlaces ni absurdos', async () => {
  const slot = (await slots(50))[0]!
  await assert.rejects(bookAppointment(tenantId, TZ, { slotId: slot.slotId, phone: nextPhone(), name: null, notes: null }), /Falta un nombre/)
  await assert.rejects(bookAppointment(tenantId, TZ, { slotId: slot.slotId, phone: nextPhone(), name: 'Visite https://x.co', notes: null }), /Falta un nombre/)
  assert.equal(validName('  Ana   Mora '), 'Ana Mora')
  for (const bad of ['', 'x', '12345678', 'ana@correo.com', 'www.algo', 'a'.repeat(61)]) assert.equal(validName(bad), null, bad)
})

test('un slotId inventado, de otra empresa o vencido no agenda', async () => {
  const slot = (await slots(52))[0]!
  await assert.rejects(bookAppointment(tenantId, TZ, { slotId: 'slot-inventado', phone: nextPhone(), name: 'Ana', notes: null }), /no existe/)
  const otra = await m.Tenant.create({ slug: 'otra-agenda', name: 'Otra', status: 'active', timezone: TZ })
  await assert.rejects(bookAppointment(String(otra.id), TZ, { slotId: slot.slotId, phone: nextPhone(), name: 'Ana', notes: null }), /no existe/)
  await assert.rejects(bookAppointment(tenantId, TZ, { slotId: slot.slotId, phone: nextPhone(), name: 'Ana', notes: null }, new Date(Date.now() + 20 * 60_000)), /venció/)
})

test('dos reservas simultáneas al mismo hueco: entra una y la otra pide otro hueco', async () => {
  const slot = (await slots(60))[0]!
  const results = await Promise.allSettled([
    bookAppointment(tenantId, TZ, { slotId: slot.slotId, phone: nextPhone(), name: 'Primera Persona', notes: null }),
    bookAppointment(tenantId, TZ, { slotId: slot.slotId, phone: nextPhone(), name: 'Segunda Persona', notes: null }),
  ])
  assert.deepEqual(results.map((r) => r.status).sort(), ['fulfilled', 'rejected'])
  const failed = results.find((r) => r.status === 'rejected') as PromiseRejectedResult
  assert.match(String(failed.reason.message), /ya se ocupó/)
})

test('reprogramar o cancelar: nunca la cita de otro cliente; con poco margen lo hace una persona', async () => {
  const ana = nextPhone()
  const luis = nextPhone()
  const booked = await bookAppointment(tenantId, TZ, { slotId: (await slots(70))[0]!.slotId, phone: ana, name: 'Ana Solís', notes: null })
  await bookAppointment(tenantId, TZ, { slotId: (await slots(71))[0]!.slotId, phone: luis, name: 'Luis Mora', notes: null })
  const anaId = String((await m.Customer.findOne({ where: { tenantId, phone: ana } }))!.id)
  const luisId = String((await m.Customer.findOne({ where: { tenantId, phone: luis } }))!.id)
  const target = (await slots(80))[0]!

  // Luis no puede mover ni cancelar la cita de Ana (aunque la IA conozca el id).
  await assert.rejects(rescheduleAppointment(tenantId, TZ, { customerIds: [luisId], appointmentId: booked.citaId, slotId: target.slotId }), /no es de esta persona/)
  await assert.rejects(cancelAppointment(tenantId, TZ, { customerIds: [luisId], appointmentId: booked.citaId, reason: null }), /no es de esta persona/)
  await assert.rejects(cancelAppointment(tenantId, TZ, { customerIds: [], appointmentId: booked.citaId, reason: null }), /no es cliente/)

  const moved = await rescheduleAppointment(tenantId, TZ, { customerIds: [anaId], appointmentId: booked.citaId, slotId: target.slotId })
  assert.equal(moved.hecho, true)
  assert.equal(moved.cita!.horaLocal, target.horaLocal)

  // A menos de 24 h (por defecto): lo hace una persona y la cita no cambia.
  const soon = await bookAppointment(tenantId, TZ, { slotId: (await slots(3))[0]!.slotId, phone: nextPhone(), name: 'Pronto Ya', notes: null })
  const soonCustomer = String((await m.Appointment.findByPk(soon.citaId))!.customerId)
  const blocked = await cancelAppointment(tenantId, TZ, { customerIds: [soonCustomer], appointmentId: soon.citaId, reason: null })
  assert.deepEqual([blocked.hecho, blocked.requierePersona], [false, true])
  assert.match(blocked.motivo!, /24 horas/)
  assert.equal((await m.Appointment.findByPk(soon.citaId))!.status, 'scheduled')

  const cancelled = await cancelAppointment(tenantId, TZ, { customerIds: [anaId], appointmentId: booked.citaId, reason: 'Viaje' })
  assert.equal(cancelled.hecho, true)
  assert.equal((await m.Appointment.findByPk(booked.citaId))!.status, 'cancelled')
})

test('con aprobación: la cita queda por aprobar, ocupa el hueco y vence sola (avisa al cliente y a la bandeja)', async () => {
  assert.equal((await api('PUT', '/agenda/settings', { bookingApproval: true, changeCutoffHours: 24, approvalHoldHours: 0, maxBotAppointments: 2 })).status, 400)
  const saved = await api('PUT', '/agenda/settings', { bookingApproval: true, changeCutoffHours: 12, approvalHoldHours: 6, maxBotAppointments: 3 })
  assert.equal(saved.status, 200)
  assert.deepEqual(saved.body.settings, { bookingApproval: true, changeCutoffHours: 12, approvalHoldHours: 6, maxBotAppointments: 3 })
  assert.equal((await api('GET', '/agenda/hours')).body.settings.bookingApproval, true)

  const phone = nextPhone()
  await chatWith(phone)
  const slot = (await slots(90))[0]!
  const now = new Date()
  const booked = await bookAppointment(tenantId, TZ, { slotId: slot.slotId, phone, name: 'Rosa Vega', notes: null }, now)
  assert.equal(booked.porAprobar, true)
  const row = await m.Appointment.findByPk(booked.citaId)
  assert.equal(row!.approvalUntil!.getTime(), now.getTime() + 6 * 3_600_000)
  // Ocupa el hueco mientras espera.
  assert.ok(!(await slots(90)).some((s) => s.fechaLocal === slot.fechaLocal && s.horaLocal === slot.horaLocal))
  // En las estadísticas y en la agenda del día se distingue.
  const port = createAgentDataPort(tenantId, { timezone: TZ })
  const day = new Date(row!.startsAt.getTime() - 3_600_000)
  assert.equal((await port.appointmentStats(day, new Date(day.getTime() + 2 * 3_600_000))).byStatus.por_aprobar, 1)
  const listed = (await port.appointmentsBetween(day, new Date(day.getTime() + 2 * 3_600_000))).find((a) => a.id === booked.citaId)
  assert.deepEqual([listed!.porAprobar, listed!.recienAgendada], [true, true])

  // Vence: se libera el hueco, se avisa al cliente con otros horarios y queda en la bandeja.
  sent.length = 0
  assert.equal(await expireApprovals(new Date(now.getTime() + 7 * 3_600_000)), 1)
  assert.equal((await m.Appointment.findByPk(booked.citaId))!.status, 'cancelled')
  assert.equal(sent.length, 1)
  assert.equal(sent[0]!.chatId, chatOf(phone))
  assert.match(sent[0]!.text, /no pudimos confirmar/)
  const notice = await m.WahaMessage.findOne({ where: { tenantId, chatId: chatOf(phone), direction: 'in' }, order: [['id', 'DESC']] })
  assert.equal(notice!.botNote, WAHA_EXPIRED_NOTE)
  assert.equal(await expireApprovals(new Date(now.getTime() + 8 * 3_600_000)), 0, 'no se vence dos veces')
})

test('aprobar o rechazar desde el panel avisa por WhatsApp una sola vez', async () => {
  const phone = nextPhone()
  await chatWith(phone)
  const approve = await bookAppointment(tenantId, TZ, { slotId: (await slots(100))[0]!.slotId, phone, name: 'Eva Ruiz', notes: null })
  const reject = await bookAppointment(tenantId, TZ, { slotId: (await slots(110))[0]!.slotId, phone, name: null, notes: null })
  sent.length = 0
  const first = await api('POST', `/agenda/appointments/${approve.citaId}/approve`)
  assert.deepEqual([first.status, first.body.notified], [200, true])
  assert.equal((await api('POST', `/agenda/appointments/${approve.citaId}/approve`)).status, 409)
  assert.equal((await m.Appointment.findByPk(approve.citaId))!.status, 'confirmed')
  assert.match(sent[0]!.text, /quedó confirmada/)
  const rejected = await api('POST', `/agenda/appointments/${reject.citaId}/reject`)
  assert.equal(rejected.status, 200)
  assert.equal((await m.Appointment.findByPk(reject.citaId))!.status, 'cancelled')
  assert.match(sent[1]!.text, /Tenemos libre/)
  assert.equal(sent.length, 2)
  const listed = await api('GET', '/agenda/appointments')
  assert.equal(listed.status, 200)
  // Sin aprobación para las pruebas siguientes.
  await api('PUT', '/agenda/settings', { bookingApproval: false, changeCutoffHours: 24, approvalHoldHours: 12, maxBotAppointments: 2 })
})

test('«sí» por WhatsApp: solo responde a la última confirmación enviada', async () => {
  const phone = nextPhone()
  const chatId = chatOf(phone)
  const customer = await m.Customer.create({ tenantId, fullName: 'Paula Rojas', phone })
  const make = async (hours: number) => m.Appointment.create({
    tenantId, customerId: customer.id, serviceId, startsAt: new Date(Date.now() + hours * 3_600_000), endsAt: new Date(Date.now() + (hours + 0.5) * 3_600_000), price: '1.00',
  })
  const older = await make(30)
  const newer = await make(54)
  const now = new Date()
  const base = { tenantId, agentCode: 'citas', chatId, customerName: 'Paula Rojas', entityType: 'appointment' as const, attempts: 1 }
  await m.AgentFollowUp.create({ ...base, entityId: older.id, status: 'waiting', lastSentAt: new Date(now.getTime() - 3_600_000) })
  const last = await m.AgentFollowUp.create({ ...base, entityId: newer.id, status: 'won', lastSentAt: new Date(now.getTime() - 60_000), resolvedAt: now })
  // La última ya se respondió: un «sí» no confirma la vieja.
  assert.equal(await answerAppointmentReply(tenantId, chatId, 'sí', now), null)
  assert.equal((await m.Appointment.findByPk(older.id))!.status, 'scheduled')

  await last.update({ status: 'waiting', resolvedAt: null })
  // Después de la confirmación el bot habló de otra cosa: el «sí» lo atiende la IA.
  await m.WahaMessage.create({ tenantId, session: SESSION, messageId: `out-${phone}`, chatId, text: 'Tenemos libre…', direction: 'out', sender: 'bot', status: 'sent', createdAt: new Date(now.getTime() + 5 * 60_000) })
  assert.equal(await answerAppointmentReply(tenantId, chatId, 'sí', new Date(now.getTime() + 6 * 60_000)), null)
  await m.WahaMessage.destroy({ where: { tenantId, messageId: `out-${phone}` } })
  const reply = await answerAppointmentReply(tenantId, chatId, 'sí', now)
  assert.equal(reply?.status, 'confirmed')
  assert.equal((await m.Appointment.findByPk(newer.id))!.status, 'confirmed')
  assert.equal((await m.Appointment.findByPk(older.id))!.status, 'scheduled')
})

test('herramientas: agendar, mover y cancelar solo con el módulo de citas y horario', () => {
  assert.ok(!wahaTools(['crm', 'appointments']).includes('agendar_cita'))
  assert.deepEqual(wahaTools(['crm', 'appointments'], 'atencion', { agenda: true }).filter((t) => t.endsWith('_cita')), ['agendar_cita', 'reprogramar_cita', 'cancelar_cita'])
})

/** IA simulada que consulta disponibilidad, agenda el primer hueco y responde con su hora. */
function bookingLlm(name: string | null): LlmClient & { calls: string[] } {
  const calls: string[] = []
  const call = (fn: string, args: unknown): LlmResponse => ({
    message: { content: null, tool_calls: [{ id: `c${calls.length}`, type: 'function', function: { name: fn, arguments: JSON.stringify(args) } }] },
    usage: { promptTokens: 10, completionTokens: 5, cacheHitTokens: 0 },
  })
  return {
    calls,
    async chat(request: ChatRequest): Promise<LlmResponse> {
      const tools = request.messages.filter((x) => x.role === 'tool').map((x) => String(x.content))
      const offered = tools.map((t) => /"slotId":"([^"]+)"/.exec(t)).find(Boolean)
      const booked = tools.map((t) => /"citaId":"([^"]+)".*"fechaLocal":"([^"]+)","horaLocal":"([^"]+)"/.exec(t)).find(Boolean)
      if (!offered) return calls.push('disponibilidad'), call('disponibilidad', { servicio: 'Limpieza dental', desde: null, hasta: null, profesional: null })
      if (!booked) return calls.push('agendar_cita'), call('agendar_cita', { slotId: offered[1], nombre: name, nota: 'Limpieza' })
      calls.push('entregar_resultado')
      return call('entregar_resultado', {
        respuesta: `Listo: su cita quedó agendada el ${booked[2]} a las ${booked[3]}.`, intencion: 'cita', escalar: false, motivoEscalamiento: null, prospectoId: null,
      })
    },
  }
}

test('flujo completo por WhatsApp: la IA agenda con el número del chat, responde la hora y queda registrado', async () => {
  const phone = nextPhone()
  const llm = bookingLlm('Carla Jiménez')
  setLlmClientForTests(llm)
  const message = {
    tenantId, session: SESSION, messageId: `wa-${phone}`, chatId: chatOf(phone), text: 'Quiero una cita para limpieza, me llamo Carla', contactName: 'Carla',
  }
  await m.WahaMessage.create(message)
  sent.length = 0
  await processWahaMessage(waha, message, sender)
  assert.deepEqual(llm.calls, ['disponibilidad', 'agendar_cita', 'entregar_resultado'])

  const customer = await m.Customer.findOne({ where: { tenantId, phone } })
  assert.equal(customer!.fullName, 'Carla Jiménez')
  const appointment = await m.Appointment.findOne({ where: { tenantId, customerId: customer!.id } })
  assert.equal(appointment!.bookedVia, 'whatsapp')
  const hour = appointment!.startsAt.toLocaleTimeString('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
  assert.equal(sent.length, 1)
  assert.ok(sent[0]!.text.includes(hour), 'la respuesta dice la hora local de la cita')

  const stored = await m.WahaMessage.findOne({ where: { tenantId, messageId: message.messageId } })
  assert.equal(stored!.status, 'sent')
  assert.equal(stored!.botNote, WAHA_BOOKED_NOTE, 'agendada sola: no queda por atender')
  const run = await m.AgentRun.findOne({ where: { tenantId, trigger: 'whatsapp' }, order: [['id', 'DESC']] })
  assert.equal(run!.output, null, 'sin texto del chat en agent_runs')
  const actions = await m.AgentRunAction.findAll({ where: { tenantId, runId: run!.id } })
  assert.deepEqual(actions.map((a) => [a.action, a.itemKey, a.mode, a.userId ?? null]), [['appointment_booked', String(appointment!.id), 'automatico', null]])
})
