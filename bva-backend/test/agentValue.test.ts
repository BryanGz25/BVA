import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { Sequelize } from 'sequelize'

process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS ??= '4'
process.env.AGENTS_LLM_API_KEY = ''

const { initModels } = await import('../src/models/index.js')
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')
const { signSessionToken } = await import('../src/utils/jwt.js')
const { generateAgentToken } = await import('../src/utils/agentToken.js')
const { syncAgentCatalog } = await import('../src/services/agentService.js')
const { ensureAgentProducts } = await import('../src/services/agentCatalog.js')
const { trackFollowUp, REMINDER_SENT_ACTION } = await import('../src/services/agentFollowUps.js')
const { minutesSaved, periodsFor, platformAgentValue, tenantAgentValue, valueFor } = await import('../src/services/agentValue.js')

/*
 * Valor de los agentes (paso 6): solo lo hecho de verdad, sin doble conteo, por mes local de cada
 * empresa y sin datos personales en ninguna respuesta.
 */

const db = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(db)

/** «Ahora»: martes 15 de diciembre de 2026, 12:00 en Costa Rica (UTC−6). */
const NOW = new Date('2026-12-15T18:00:00.000Z')
const DAY = 86_400_000
/** Instante UTC de una hora local de Costa Rica. */
const cr = (day: string, hhmm = '10:00') => new Date(Date.parse(`${day}T${hhmm}:00.000Z`) + 6 * 3_600_000)

/** Datos personales sembrados: ninguna respuesta puede traerlos. */
const PERSONAL = ['Laura Secreta', '88887777', 'laura@secreto.cr', 'texto privado del chat', 'Pedro Privado', 'Prospecto Privado']

let server: Server
let url = ''
const ids: Record<string, string> = {}
const agentId: Record<string, string> = {}
const auth: Record<string, string> = {}
let token = ''

async function userCookie(tenant: string, role: 'owner' | 'admin' | 'agent' | 'viewer') {
  const user = await m.User.createUser({ tenantId: ids[tenant]!, email: `${role}@${tenant}.cr`, password: 'ClaveSegura2026', fullName: `Usuario ${role}`, role }, { rounds: 4 })
  const session = await m.Session.start({ kind: 'user', subjectId: String(user.id), tenantId: ids[tenant]!, ip: '127.0.0.1', userAgent: 'test' })
  return {
    id: String(user.id),
    cookie: `${config.session.cookieName}=${signSessionToken({ subjectId: String(user.id), sessionId: session.id, kind: 'user', tenantId: ids[tenant]!, role }, session.expiresAt, config.jwt)}`,
  }
}

async function adminCookie(adminRole: 'readonly' | 'support' = 'readonly') {
  const admin = await m.SuperAdmin.createAdmin({ email: `${adminRole}@bva.cr`, fullName: adminRole, password: 'ClaveSegura2026', adminRole }, { rounds: 4 })
  const session = await m.Session.start({ kind: 'super_admin', subjectId: String(admin.id), tenantId: null, ip: '127.0.0.1', userAgent: 'test' })
  return `${config.session.cookieName}=${signSessionToken({ subjectId: String(admin.id), sessionId: session.id, kind: 'super_admin', tenantId: null, role: 'super_admin' }, session.expiresAt, config.jwt)}`
}

async function get(path: string, headers: Record<string, string>, init: { method?: string; body?: unknown } = {}) {
  const response = await fetch(`${url}${path}`, {
    method: init.method ?? 'GET',
    headers: { origin: config.corsOrigins[0]!, ...(init.body === undefined ? {} : { 'content-type': 'application/json' }), ...headers },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  })
  const text = await response.text()
  return { status: response.status, text, body: (text ? JSON.parse(text) : null) as any }
}

const run = (tenant: string, code: string, at: Date, extra: Record<string, unknown> = {}) =>
  m.AgentRun.create({ tenantId: ids[tenant]!, agentId: agentId[code]!, trigger: 'user', inputSummary: 'x', result: 'ok', steps: 1, promptTokens: 1000, completionTokens: 100, durationMs: 1, executedAt: at, ...extra } as never)
const action = (tenant: string, runId: unknown, kind: string, itemKey: string, at: Date, ref: string | null = null) =>
  m.AgentRunAction.create({ tenantId: ids[tenant]!, runId: runId as string, userId: null, action: kind as never, itemKey, mode: 'automatico', ref, createdAt: at } as never)
const audit = (tenant: string, action: string, entityType: string, entityId: string, at: Date, metadata: unknown = null) =>
  m.AuditLog.create({ actorKind: 'system', actorId: null, actorLabel: 'prueba', tenantId: ids[tenant]!, action, entityType, entityId, metadata, ip: null, userAgent: null, createdAt: at } as never)

before(async () => {
  await db.sync({ force: true })
  await syncAgentCatalog()
  await ensureAgentProducts()
  for (const a of await m.Agent.findAll()) agentId[a.code] = String(a.id)
  const tenant = async (slug: string, extra: Record<string, unknown> = {}) => {
    ids[slug] = String((await m.Tenant.create({ slug, name: `Empresa ${slug}`, status: 'active', ...extra } as never)).id)
  }
  await tenant('clinica')
  await tenant('otra')
  await tenant('tokio', { timezone: 'Asia/Tokyo' })
  await tenant('bva', { isPlatform: true })
  await tenant('demo', { isTest: true })

  const license = (slug: string, code: string, source = 'manual', from = new Date(NOW.getTime() - 90 * DAY)) =>
    m.AgentLicense.create({ tenantId: ids[slug]!, agentId: agentId[code]!, activeFrom: from, source } as never)
  await license('clinica', 'atencion', 'paid')
  await license('clinica', 'citas', 'courtesy')
  for (const code of ['cobros', 'ventas', 'logistica', 'facturas', 'rrhh', 'inventario']) await license('clinica', code)
  await license('otra', 'atencion', 'trial')
  await license('bva', 'atencion')
  await license('demo', 'atencion')

  for (const role of ['owner', 'admin', 'agent', 'viewer'] as const) auth[role] = (await userCookie('clinica', role)).cookie
  auth.otra = (await userCookie('otra', 'owner')).cookie
  auth.super = await adminCookie()
  auth.support = await adminCookie('support')
  const owner = await m.User.findOne({ where: { email: 'owner@clinica.cr' } })
  const generated = generateAgentToken()
  token = generated.token
  await m.AgentToken.create({ tenantId: ids.clinica!, createdBy: owner!.id, name: 'n8n', prefix: generated.prefix, tokenHash: generated.tokenHash, scopes: ['atencion'], expiresAt: new Date(Date.now() + 30 * DAY) } as never)

  /* ── Clínica: datos de diciembre (y bordes de noviembre) ── */
  const customer = await m.Customer.create({ tenantId: ids.clinica!, fullName: 'Laura Secreta', phone: '+50688887777', email: 'laura@secreto.cr', source: 'web' } as never)
  const service = await m.Service.create({ tenantId: ids.clinica!, name: 'Consulta', durationMin: 30, price: '15000.00' } as never)
  const appointment = (status: string, approvalUntil: Date | null, startsAt = cr('2026-12-20')) =>
    m.Appointment.create({ tenantId: ids.clinica!, customerId: customer.id, serviceId: service.id, startsAt, endsAt: new Date(startsAt.getTime() + 30 * 60_000), price: '15000.00', status, approvalUntil } as never)
  const auto = await appointment('scheduled', null)
  const pending = await appointment('scheduled', cr('2026-12-16'))
  const rejected = await appointment('cancelled', cr('2026-12-04'))
  const approved = await appointment('confirmed', null)
  const cancelledByBot = await appointment('cancelled', null)

  const bot = await run('clinica', 'atencion', cr('2026-12-03'), { trigger: 'whatsapp' })
  for (const a of [auto, pending, rejected, approved]) await action('clinica', bot.id, 'appointment_booked', String(a.id), cr('2026-12-03'))
  await action('clinica', bot.id, 'appointment_moved', String(auto.id), cr('2026-12-03', '11:00'))
  await action('clinica', bot.id, 'appointment_cancelled', String(cancelledByBot.id), cr('2026-12-03'))

  // Prospectos: L1 captado y ganado en diciembre (actualizado y luego convertido: cuenta una vez),
  // L2 captado en noviembre y ganado en diciembre, L3 ganado en noviembre y convertido en diciembre
  // (no vuelve a contar), L4 no lo captó el agente. L5/L6: borde del mes en Costa Rica.
  const lead = (status: string, value: string) => m.Lead.create({ tenantId: ids.clinica!, fullName: 'Prospecto Privado', phone: '88887777', status, estimatedValue: value } as never)
  const [l1, l2, l3, l4, l5, l6] = await Promise.all([lead('won', '100000.00'), lead('won', '50000.00'), lead('won', '70000.00'), lead('won', '90000.00'), lead('new', '1.00'), lead('new', '1.00')])
  const novRun = await run('clinica', 'atencion', cr('2026-11-10'), { trigger: 'whatsapp' })
  const octRun = await run('clinica', 'atencion', cr('2026-10-10'), { trigger: 'whatsapp' })
  await action('clinica', bot.id, 'lead_captured', String(l1!.id), cr('2026-12-03'))
  await action('clinica', novRun.id, 'lead_captured', String(l2!.id), cr('2026-11-10'))
  await action('clinica', octRun.id, 'lead_captured', String(l3!.id), cr('2026-10-10'))
  await action('clinica', novRun.id, 'lead_captured', String(l5!.id), new Date('2026-12-01T05:59:59.000Z'))
  await action('clinica', bot.id, 'lead_captured', String(l6!.id), new Date('2026-12-01T06:00:00.000Z'))
  await audit('clinica', 'crm.lead.update', 'lead', String(l1!.id), cr('2026-12-05'), { from: 'qualified', to: 'won' })
  await audit('clinica', 'crm.lead.convert', 'lead', String(l1!.id), cr('2026-12-06'))
  await audit('clinica', 'crm.lead.update', 'lead', String(l2!.id), cr('2026-12-07'), { from: 'new', to: 'won' })
  await audit('clinica', 'crm.lead.update', 'lead', String(l3!.id), cr('2026-11-12'), { from: 'new', to: 'won' })
  await audit('clinica', 'crm.lead.convert', 'lead', String(l3!.id), cr('2026-12-08'))
  await audit('clinica', 'crm.lead.update', 'lead', String(l4!.id), cr('2026-12-08'), { from: 'new', to: 'won' })

  // WhatsApp (chat por día): 2 resueltas por el bot (un chat en dos días), 2 con persona, 1 sin terminar.
  let n = 0
  const message = (chat: string, at: Date, direction: 'in' | 'out', sender: string, status: string) =>
    m.WahaMessage.create({ tenantId: ids.clinica!, session: 'clinica', messageId: `m${++n}`, chatId: `${chat}@c.us`, text: 'texto privado del chat', direction, sender, status, contactName: 'Laura Secreta', createdAt: at } as never)
  await message('5061', cr('2026-12-05', '09:00'), 'in', 'customer', 'sent')
  await message('5061', cr('2026-12-05', '09:01'), 'out', 'bot', 'sent')
  await message('5061', cr('2026-12-06', '09:00'), 'in', 'customer', 'sent')
  await message('5062', cr('2026-12-05'), 'in', 'customer', 'review')
  await message('5063', cr('2026-12-05'), 'in', 'customer', 'sent')
  await message('5063', cr('2026-12-05', '10:05'), 'out', 'person', 'sent')
  await message('5064', cr('2026-12-05'), 'in', 'customer', 'pending')
  // Solapes: el chat de Laura el día que el bot le agendó la cita, y un chat el día de un recordatorio de
  // cobro. Cuentan como conversaciones, pero sus minutos ya los sumó la cita o el recordatorio.
  await message('50688887777', cr('2026-12-03', '09:55'), 'in', 'customer', 'sent')
  await message('50677776666', cr('2026-12-09', '15:00'), 'in', 'customer', 'sent')

  // Citas: confirmada, cancelada a tiempo, no llegó (no cuenta), y la movida por el bot tras el aviso.
  const confirmedAppt = await appointment('confirmed', null)
  const cancelledAppt = await appointment('cancelled', null, cr('2026-12-10'))
  const noShow = await appointment('no_show', null, cr('2026-12-08'))
  const followUp = (agentCode: string, entityType: string, entityId: unknown, extra: Record<string, unknown>) =>
    m.AgentFollowUp.create({ tenantId: ids.clinica!, agentCode, entityType, entityId: String(entityId), customerName: 'Laura Secreta', lastSentAt: cr('2026-12-03'), createdAt: cr('2026-12-03'), ...extra } as never)
  await followUp('citas', 'appointment', confirmedAppt.id, { status: 'won', resolvedAt: cr('2026-12-04'), value: '15000.00' })
  await followUp('citas', 'appointment', cancelledAppt.id, { status: 'lost', resolvedAt: cr('2026-12-09') })
  await followUp('citas', 'appointment', noShow.id, { status: 'lost', resolvedAt: cr('2026-12-09') })
  await followUp('citas', 'appointment', auto.id, { createdAt: cr('2026-12-02'), lastSentAt: cr('2026-12-02') })
  await followUp('ventas', 'lead', l4!.id, { status: 'won', resolvedAt: cr('2026-12-06'), value: '200000.00' })

  // Cobros. R1: recordatorios del 2, 5 y 9 (anotados en la bitácora); abonos el 1 (antes: no), el 8 y el 9.
  const receivable = (number: string) => m.Receivable.create({ tenantId: ids.clinica!, customerId: customer.id, number, issuedAt: '2026-11-01', dueDate: '2026-11-20', amount: '100000.00' } as never)
  const [r1, r2, r3] = [await receivable('F-1'), await receivable('F-2'), await receivable('F-3')]
  const c1 = await followUp('cobros', 'receivable', r1.id, { attempts: 3, createdAt: cr('2026-12-02'), lastSentAt: cr('2026-12-09'), currency: 'CRC', chatId: '50677776666@c.us' })
  for (const [attempt, day] of [[1, '2026-12-02'], [2, '2026-12-05'], [3, '2026-12-09']] as const) {
    await audit('clinica', REMINDER_SENT_ACTION, 'agent_follow_up', String(c1.id), cr(day), { attempt, at: cr(day).toISOString() })
  }
  await audit('clinica', 'receivable.payment', 'receivable', String(r1.id), cr('2026-12-01'), { amount: '1000.00' })
  await audit('clinica', 'receivable.payment', 'receivable', String(r1.id), cr('2026-12-08'), { amount: '10000.00' })
  await audit('clinica', 'receivable.payment', 'receivable', String(r1.id), cr('2026-12-09', '12:00'), { amount: '5000.00' })
  // R2: recordatorio el 20/11; abono el 26/11 (dentro, noviembre) y el 3/12 (13 días después: fuera).
  await followUp('cobros', 'receivable', r2.id, { attempts: 1, createdAt: cr('2026-11-20'), lastSentAt: cr('2026-11-20'), currency: 'CRC' })
  await audit('clinica', 'receivable.payment', 'receivable', String(r2.id), cr('2026-11-26'), { amount: '20000.00' })
  await audit('clinica', 'receivable.payment', 'receivable', String(r2.id), cr('2026-12-03'), { amount: '30000.00' })
  // R3: 3 recordatorios de antes de la bitácora (falta la fecha del segundo); abono el 10: aproximado.
  await followUp('cobros', 'receivable', r3.id, { attempts: 3, createdAt: cr('2026-12-01'), lastSentAt: cr('2026-12-12'), currency: 'CRC' })
  await audit('clinica', 'receivable.payment', 'receivable', String(r3.id), cr('2026-12-10'), { amount: '40000.00' })

  // Logística y facturas: solo lo aprobado y registrado por el agente.
  const logistics = await run('clinica', 'logistica', cr('2026-12-04'))
  await action('clinica', logistics.id, 'assign_dispatches', 'all', cr('2026-12-04'), '4')
  const invoices = await run('clinica', 'facturas', cr('2026-12-04'))
  const invoice = (status: string, runId: unknown) =>
    m.SupplierInvoice.create({ tenantId: ids.clinica!, runId, createdBy: owner!.id, supplier: 'Proveedor', currency: 'CRC', subtotal: '100.00', tax: '13.00', total: '113.00', status, createdAt: cr('2026-12-04') } as never)
  await invoice('approved', invoices.id)
  await invoice('pending', invoices.id)
  await invoice('rejected', invoices.id)
  await invoice('approved', null)
  // Ejecuciones de verificación fallida y error (fiabilidad).
  await run('clinica', 'atencion', cr('2026-12-04'), { result: 'revisar', reviewKind: 'verification' })
  await run('clinica', 'atencion', cr('2026-12-04'), { result: 'error' })

  /* ── Otra empresa: cosas parecidas que no deben mezclarse ── */
  const otherCustomer = await m.Customer.create({ tenantId: ids.otra!, fullName: 'Pedro Privado', source: 'web' } as never)
  const otherService = await m.Service.create({ tenantId: ids.otra!, name: 'Consulta', durationMin: 30, price: '15000.00' } as never)
  const otherAppt = await m.Appointment.create({ tenantId: ids.otra!, customerId: otherCustomer.id, serviceId: otherService.id, startsAt: cr('2026-12-20'), endsAt: cr('2026-12-20', '10:30'), price: '1.00', status: 'scheduled', approvalUntil: null } as never)
  const otherRun = await run('otra', 'atencion', new Date(NOW.getTime() - 40 * DAY), { trigger: 'whatsapp' })
  await action('otra', otherRun.id, 'appointment_booked', String(otherAppt.id), cr('2026-12-03'))
  await action('otra', otherRun.id, 'appointment_booked', String(auto.id), cr('2026-12-03'))

  /* ── Tokio: el mes empieza 15 horas antes que en Costa Rica ── */
  const tokioRun = await run('tokio', 'atencion', new Date('2026-11-30T15:00:00.000Z'))
  await action('tokio', tokioRun.id, 'lead_captured', '901', new Date('2026-11-30T14:59:59.000Z'))
  await action('tokio', tokioRun.id, 'lead_captured', '902', new Date('2026-11-30T15:00:00.000Z'))

  /* ── BVA y la empresa de prueba también trabajan ── */
  await run('bva', 'atencion', cr('2026-12-03'))
  await run('demo', 'atencion', cr('2026-12-03'))

  server = createApp().listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

after(async () => {
  await new Promise((resolve) => server.close(resolve))
  await db.close()
})

const tz = 'America/Costa_Rica'
const ref = (slug: string, timezone = tz) => ({ id: ids[slug]!, timezone, currency: 'CRC' })
const metric = (metrics: Array<{ key: string; value: number; currency?: string; approximate?: true }>, key: string) => metrics.find((x) => x.key === key)
const december = async (slug = 'clinica', timezone = tz) => {
  const { current } = periodsFor('2026-12', timezone, NOW)
  return (await valueFor([ref(slug, timezone)], current.start, current.end)).get(ids[slug]!)!
}

test('periodo: mes local, comparación con los mismos días y bordes en Costa Rica y Nueva York', () => {
  const p = periodsFor(null, tz, NOW)
  assert.equal(p.current.month, '2026-12')
  assert.equal(p.current.start.toISOString(), '2026-12-01T06:00:00.000Z')
  assert.equal(p.current.end.toISOString(), NOW.toISOString())
  assert.equal(p.current.partial, true)
  // A mitad de mes: del 1 al 15 de noviembre a la misma hora.
  assert.equal(p.previous.start.toISOString(), '2026-11-01T06:00:00.000Z')
  assert.equal(p.previous.end.toISOString(), '2026-11-15T18:00:00.000Z')
  // Mes cerrado: completo contra completo.
  const nov = periodsFor('2026-11', tz, NOW)
  assert.equal(nov.current.end.toISOString(), '2026-12-01T06:00:00.000Z')
  assert.equal(nov.previous.end.toISOString(), '2026-11-01T06:00:00.000Z')
  // Nueva York cambia de horario el 1/11/2026: noviembre empieza en UTC−4 y termina en UTC−5.
  const ny = periodsFor('2026-11', 'America/New_York', NOW)
  assert.equal(ny.current.start.toISOString(), '2026-11-01T04:00:00.000Z')
  assert.equal(ny.current.end.toISOString(), '2026-12-01T05:00:00.000Z')
  // El 31 contra un mes de 30 días: el mes anterior completo.
  const last = periodsFor(null, tz, new Date('2026-12-31T18:00:00.000Z'))
  assert.equal(last.previous.end.toISOString(), '2026-12-01T06:00:00.000Z')
  assert.throws(() => periodsFor('2027-01', tz, NOW), /todavía no empieza/)
  assert.throws(() => periodsFor('2026-13', tz, NOW), /AAAA-MM/)
})

test('atención: citas hechas (sin pendientes ni rechazadas), prospectos ganados sin doble conteo y conversaciones', async () => {
  const atencion = (await december()).get('atencion')!
  const v = (key: string) => metric(atencion.metrics, key)?.value ?? 0
  assert.equal(v('booked'), 2, 'la automática y la aprobada; no la pendiente ni la rechazada')
  assert.equal(v('moved'), 1)
  assert.equal(v('cancelled'), 1)
  assert.equal(v('leadsCaptured'), 2, 'L1 y L6 (06:00 UTC del 1/12 es diciembre en Costa Rica); L5 es noviembre')
  assert.equal(v('leadsWon'), 2, 'L1 una vez aunque se actualizó y convirtió; L2; no L3 (ganado antes) ni L4 (no lo captó el agente)')
  // Ganados y conversaciones: aproximados (solo se ve lo marcado desde el panel; chat por día sin enlace exacto).
  assert.deepEqual(metric(atencion.metrics, 'wonValue'), { key: 'wonValue', value: 150000, currency: 'CRC', approximate: true })
  assert.equal(metric(atencion.metrics, 'leadsWon')!.approximate, true)
  assert.deepEqual(metric(atencion.metrics, 'chatsResolved'), { key: 'chatsResolved', value: 4, approximate: true })
  assert.equal(v('chatsHuman'), 2)
  assert.deepEqual(atencion.runs, { total: 3, ok: 1, approval: 0, verification: 1, error: 1 })
  // Solo 2 conversaciones suman minutos: la de la cita (3/12) y la del recordatorio (9/12) ya los sumaron.
  assert.equal(v('chatsResolvedAlone'), 2)
  // 2×4 citas + 1×3 movida + 1×3 cancelada + 2×3 prospectos + 2×3 conversaciones solas (₡ no suma tiempo)
  assert.equal(atencion.minutesSaved, 26)
})

test('citas, ventas, logística y facturas: solo lo resuelto en el mes y lo aprobado', async () => {
  const value = await december()
  const v = (code: string, key: string) => metric(value.get(code)?.metrics ?? [], key)?.value ?? 0
  assert.equal(v('citas', 'confirmed'), 1)
  assert.equal(v('citas', 'cancelledEarly'), 1, 'la que no llegó no es «cancelada a tiempo»')
  assert.equal(v('citas', 'moved'), 1, 'movida por el bot después del aviso')
  assert.equal(v('citas', 'sent'), 4)
  assert.equal(v('ventas', 'advanced'), 1)
  assert.deepEqual(metric(value.get('ventas')!.metrics, 'pipeline'), { key: 'pipeline', value: 200000, currency: 'CRC' })
  assert.equal(v('logistica', 'dispatches'), 4)
  assert.equal(v('facturas', 'invoices'), 1, 'ni pendientes ni rechazadas ni las que no registró el agente')
  assert.equal(value.get('facturas')!.minutesSaved, 5)
})

test('cobros: ventana de 7 días (dentro y fuera), un abono cuenta una vez y lo incompleto queda aproximado', async () => {
  const cobros = (await december()).get('cobros')!
  const recovered = metric(cobros.metrics, 'recovered')!
  // R1: 10 000 (el 8, 3 días después del recordatorio del 5) + 5 000 (el 9, dentro de dos ventanas: una vez).
  // No: R1 el 1 (antes del primer recordatorio), R2 el 3/12 (13 días después), R3 (sin fecha conocida).
  assert.equal(recovered.value, 15000)
  assert.equal(recovered.currency, 'CRC')
  assert.equal(recovered.approximate, true, 'R3 tiene un recordatorio sin fecha')
  assert.equal(metric(cobros.metrics, 'payments')!.value, 2)
  assert.equal(metric(cobros.metrics, 'accountsPaid')!.value, 1)
  const reminders = metric(cobros.metrics, 'reminders')!
  assert.equal(reminders.value, 5, 'R1: 2, 5 y 9; R3: 1 y 12 (conocidos)')
  assert.equal(reminders.approximate, true)
  assert.equal(cobros.minutesSaved, 10)
  // Noviembre: el abono de R2 del 26 sí entra (6 días después del recordatorio).
  const { current } = periodsFor('2026-11', tz, NOW)
  const nov = (await valueFor([ref('clinica')], current.start, current.end)).get(ids.clinica!)!.get('cobros')!
  assert.equal(metric(nov.metrics, 'recovered')!.value, 20000)
})

test('cobros: cada recordatorio queda en la bitácora con ids y hora, sin nombre ni texto', async () => {
  const customer = await m.Customer.create({ tenantId: ids.otra!, fullName: 'Pedro Privado', source: 'web' } as never)
  const account = await m.Receivable.create({ tenantId: ids.otra!, customerId: customer.id, number: 'F-9', issuedAt: '2026-12-01', dueDate: '2026-12-10', amount: '1000.00' } as never)
  const at = new Date('2026-12-10T15:00:00.000Z')
  await trackFollowUp(ids.otra!, 'cobros', { type: 'receivable', id: String(account.id), customerName: 'Pedro Privado' }, null, at)
  await trackFollowUp(ids.otra!, 'cobros', { type: 'receivable', id: String(account.id), customerName: 'Pedro Privado' }, null, new Date(at.getTime() + 3 * DAY))
  // Un reintento el mismo día no es otro recordatorio.
  await trackFollowUp(ids.otra!, 'cobros', { type: 'receivable', id: String(account.id), customerName: 'Pedro Privado' }, null, new Date(at.getTime() + 3 * DAY + 60_000))
  const logs = await m.AuditLog.findAll({ where: { tenantId: ids.otra!, action: REMINDER_SENT_ACTION }, order: [['id', 'ASC']] })
  assert.deepEqual(logs.map((l) => (l.metadata as { attempt: number }).attempt), [1, 2])
  assert.equal((logs[1]!.metadata as { at: string }).at, new Date(at.getTime() + 3 * DAY).toISOString())
  assert.ok(!JSON.stringify(logs.map((l) => l.toJSON())).includes('Pedro'))
  // Otros agentes (citas) no se anotan.
  await trackFollowUp(ids.otra!, 'citas', { type: 'appointment', id: '77', customerName: 'Pedro Privado' }, null, at)
  assert.equal(await m.AuditLog.count({ where: { tenantId: ids.otra!, action: REMINDER_SENT_ACTION } }), 2)
})

test('aislamiento: cada empresa ve lo suyo aunque ids de otra coincidan', async () => {
  const otra = (await december('otra')).get('atencion')!
  // Su cita y la de la clínica que «reservó» con un id ajeno: solo cuenta la suya (y la ajena no existe para ella).
  assert.equal(metric(otra.metrics, 'booked')!.value, 1)
  const clinica = (await december()).get('atencion')!
  assert.equal(metric(clinica.metrics, 'booked')!.value, 2)
  // Juntas en un mismo grupo (como en /admin): mismas cifras.
  const { current } = periodsFor('2026-12', tz, NOW)
  const both = await valueFor([ref('clinica'), ref('otra')], current.start, current.end)
  assert.deepEqual(both.get(ids.clinica!)!.get('atencion'), clinica)
  assert.deepEqual(both.get(ids.otra!)!.get('atencion'), otra)
})

test('otra zona horaria: en Tokio diciembre empieza el 30/11 a las 15:00 UTC', async () => {
  const tokio = (await december('tokio', 'Asia/Tokyo')).get('atencion')!
  assert.equal(metric(tokio.metrics, 'leadsCaptured')!.value, 1)
  const { current } = periodsFor('2026-11', 'Asia/Tokyo', NOW)
  const nov = (await valueFor([ref('tokio', 'Asia/Tokyo')], current.start, current.end)).get(ids.tokio!)!.get('atencion')!
  assert.equal(metric(nov.metrics, 'leadsCaptured')!.value, 1)
})

test('vista de la empresa: precio de la licencia, mes anterior y, sin actividad, qué falta (no ceros)', async () => {
  const view = await tenantAgentValue(ids.clinica!, '2026-12', NOW)
  assert.equal(view.month, '2026-12')
  assert.equal(view.compare.month, '2026-11')
  const atencion = view.agents.find((a) => a.code === 'atencion')!
  assert.equal(atencion.active, true)
  assert.equal(atencion.setup, null)
  assert.ok(atencion.price && Number(atencion.price.total) > Number(atencion.price.price), 'mensual más IVA')
  // Mismos días de noviembre (1-15): L2 (10/11) sí; L5 (30/11, 23:59 local) no.
  assert.equal(metric(atencion.previous.metrics, 'leadsCaptured')?.value, 1)
  const rrhh = view.agents.find((a) => a.code === 'rrhh')!
  assert.equal(rrhh.active, false)
  assert.deepEqual(rrhh.metrics, [])
  assert.equal(rrhh.setup?.schedule, false, 'RR. HH. no tiene trabajo automático')
  assert.ok(rrhh.setup!.missing.data.length > 0, 'le falta el módulo con sus datos')
  assert.equal(view.agents.find((a) => a.code === 'inventario')!.setup?.schedule, true, 'inventario sí: falta activarlo')
  // Un agente sin licencia ni actividad no aparece.
  assert.ok(!view.agents.some((a) => a.code === 'analista'))
  assert.equal(minutesSaved('atencion', [{ key: 'wonValue', value: 99, currency: 'CRC' }]), 0)
})

test('estado vacío: empresa sin licencias ni actividad', async () => {
  const empty = await m.Tenant.create({ slug: 'vacia', name: 'Vacía', status: 'active' } as never)
  const view = await tenantAgentValue(String(empty.id), null, NOW)
  assert.deepEqual(view.agents, [])
  assert.equal(view.totals.minutesSaved, 0)
})

test('HTTP: solo owner y admin, la empresa sale de la sesión y no hay datos personales', async () => {
  const owner = await get('/api/agents/value?month=2026-12', { cookie: auth.owner! })
  assert.equal(owner.status, 200)
  assert.ok(owner.body.agents.some((a: { code: string }) => a.code === 'atencion'))
  for (const word of PERSONAL) assert.ok(!owner.text.includes(word), `no debe traer «${word}»`)
  assert.equal((await get('/api/agents/value?month=2026-12', { cookie: auth.admin! })).status, 200)
  assert.equal((await get('/api/agents/value', { cookie: auth.agent! })).status, 403)
  assert.equal((await get('/api/agents/value', { cookie: auth.viewer! })).status, 403)
  assert.equal((await get('/api/agents/value', { authorization: `Bearer ${token}` })).status, 403, 'un token de agente no ve el valor')
  assert.equal((await get('/api/agents/value', {})).status, 401)
  assert.equal((await get('/api/agents/value?month=diciembre', { cookie: auth.owner! })).status, 400)
  // Pedir la empresa por la consulta no cambia nada.
  const other = await get(`/api/agents/value?month=2026-12&tenantId=${ids.clinica}`, { cookie: auth.otra! })
  assert.equal(other.status, 200)
  const booked = other.body.agents.find((a: { code: string }) => a.code === 'atencion').metrics.find((x: { key: string }) => x.key === 'booked')
  assert.equal(booked.value, 1)
})

test('/admin: valor, fiabilidad, costo de IA y margen; sin BVA ni pruebas por defecto; licencias sin uso', async () => {
  assert.equal((await get('/api/admin/agents/value', { cookie: auth.owner! })).status, 403)
  const res = await get('/api/admin/agents/value?month=2026-12', { cookie: auth.super! })
  assert.equal(res.status, 200)
  for (const word of PERSONAL) assert.ok(!res.text.includes(word), `no debe traer «${word}»`)
  const tenants = new Set(res.body.rows.map((r: { tenantId: string }) => r.tenantId))
  assert.ok(tenants.has(ids.clinica) && !tenants.has(ids.bva) && !tenants.has(ids.demo))
  const all = await get('/api/admin/agents/value?month=2026-12&platform=include&test=include', { cookie: auth.super! })
  const allTenants = new Set(all.body.rows.map((r: { tenantId: string }) => r.tenantId))
  assert.ok(allTenants.has(ids.bva) && allTenants.has(ids.demo))

  const view = await platformAgentValue('2026-12', { excludePlatform: true, excludeTest: true }, NOW)
  const atencion = view.rows.find((r) => r.tenantId === ids.clinica && r.code === 'atencion')!
  assert.ok(Number(atencion.aiCost) > 0)
  // Licencia pagada: ingreso = precio sin IVA, margen = ingreso − costo de IA.
  assert.equal(atencion.licenseSource, 'paid')
  assert.equal(atencion.revenue, atencion.price)
  assert.equal(atencion.margin, (Number(atencion.price) - Number(atencion.aiCost)).toFixed(2))
  // Cortesía, prueba o manual: sin ingreso ni margen (no es una pérdida), solo su origen y su costo de IA.
  for (const [tenant, code, source] of [[ids.clinica, 'citas', 'courtesy'], [ids.otra, 'atencion', 'trial'], [ids.clinica, 'cobros', 'manual']] as const) {
    const row = view.rows.find((r) => r.tenantId === tenant && r.code === code)!
    assert.equal(row.licenseSource, source)
    assert.equal(row.revenue, null)
    assert.equal(row.margin, null)
    assert.match(row.aiCost, /^\d+\.\d{2}$/)
  }
  assert.equal(atencion.runs.error, 1)
  assert.equal(metric(atencion.metrics, 'booked')!.value, 2)
  // Sin uso en 30 días: rrhh, citas, cobros, ventas de la clínica (sin ejecuciones) y atención de «otra» (hace 40 días).
  const idle = view.idle.map((i) => `${i.tenantId}:${i.code}`)
  assert.ok(idle.includes(`${ids.otra}:atencion`))
  assert.ok(idle.includes(`${ids.clinica}:rrhh`))
  assert.ok(!idle.includes(`${ids.clinica}:atencion`))
  assert.ok(!idle.some((i) => i.startsWith(`${ids.bva}:`)), 'BVA excluida')
})

test('/admin: el equipo con permiso marca una empresa de prueba (y sale de las cifras por defecto)', async () => {
  const path = `/api/admin/tenants/${ids.otra}`
  assert.equal((await get(path, { cookie: auth.super! }, { method: 'PATCH', body: { isTest: true } })).status, 403, 'solo lectura no cambia nada')
  const marked = await get(path, { cookie: auth.support! }, { method: 'PATCH', body: { isTest: true } })
  assert.equal(marked.status, 200)
  assert.equal(marked.body.tenant.isTest, true)
  const view = await platformAgentValue('2026-12', { excludePlatform: true, excludeTest: true }, NOW)
  assert.ok(!view.rows.some((r) => r.tenantId === ids.otra))
  assert.equal((await get(path, { cookie: auth.support! }, { method: 'PATCH', body: { isTest: 'si' } })).status, 400)
  await get(path, { cookie: auth.support! }, { method: 'PATCH', body: { isTest: false } })
})

test('sin N+1: las mismas consultas con 1 empresa que con 3 de la misma zona', async (t) => {
  const { current } = periodsFor('2026-12', tz, NOW)
  let queries = 0
  // `options.logging` existe en tiempo de ejecución aunque los tipos de Sequelize no lo publiquen.
  const options = (db as unknown as { options: { logging: unknown } }).options
  const count = async (refs: ReturnType<typeof ref>[]) => {
    queries = 0
    options.logging = () => { queries++ }
    try {
      await valueFor(refs, current.start, current.end)
    } finally {
      options.logging = false
    }
    return queries
  }
  await count([ref('clinica')]) // calienta el catálogo de agentes (una vez por proceso)
  const one = await count([ref('clinica')])
  const three = await count([ref('clinica'), ref('otra'), ref('demo')])
  assert.equal(three, one)
  assert.ok(one <= 21, `consultas por grupo: ${one}`)
  t.diagnostic(`consultas por grupo de empresas y periodo: ${one}`)
})
