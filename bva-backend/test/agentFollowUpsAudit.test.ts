import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { Sequelize } from 'sequelize'

/**
 * La nota en la bitácora de cada recordatorio de cobro (paso 6) solo agrega una fila en audit_logs: no
 * cambia cuántos mensajes salen, a qué chat ni con qué texto, ni crea o duplica seguimientos. Se corre el
 * mismo escenario dos veces, con la bitácora funcionando y con la bitácora fallando, y debe dar lo mismo.
 */

process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.WAHA_WEBHOOK_SECRET = 'clave-hmac-de-waha-para-las-pruebas-bitacora'
process.env.WAHA_BASE_URL = 'http://waha:3000'
process.env.WAHA_API_KEY = 'clave-api'
process.env.AGENTS_LLM_API_KEY = ''

const { initModels } = await import('../src/models/index.js')
const { syncAgentCatalog } = await import('../src/services/agentService.js')
const { setChatSenderForTests } = await import('../src/services/wahaChats.js')
const { autoRemind, trackFollowUp, REMINDER_SENT_ACTION } = await import('../src/services/agentFollowUps.js')

const db = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(db)
const DAY = 86_400_000
const NOW = new Date('2026-12-15T18:00:00.000Z')

type Sent = { chatId: string; text: string }
let outbox: Sent[] = []
setChatSenderForTests({ async sendText({ chatId, text }) { outbox.push({ chatId, text }); return { id: `out-${outbox.length}` } } })

before(async () => {
  await db.sync({ force: true })
  await syncAgentCatalog()
})

after(async () => {
  setChatSenderForTests(null)
  await db.close()
})

/**
 * Una empresa con cobros automático: A y B ya les toca el 2.º recordatorio, C todavía no, D no tiene chat,
 * E está pagada. Todas con el mismo nombre de empresa para comparar los textos.
 */
async function scenario(slug: string) {
  const tenant = await m.Tenant.create({ slug, name: 'Clínica Igual', status: 'active' } as never)
  const tenantId = String(tenant.id)
  await m.WahaSession.create({ tenantId, session: `s-${slug}`, enabled: true } as never)
  await m.AgentSchedule.create({ tenantId, agentCode: 'cobros', enabled: true, autoSend: true } as never)
  let n = 0
  const rows: Array<[string, string | null, Date, string]> = [
    ['A', '50680000001@c.us', new Date(NOW.getTime() - 4 * DAY), '0.00'],
    ['B', '50680000002@c.us', new Date(NOW.getTime() - 5 * DAY), '0.00'],
    ['C', '50680000003@c.us', new Date(NOW.getTime() - 1 * DAY), '0.00'],
    ['D', null, new Date(NOW.getTime() - 6 * DAY), '0.00'],
    ['E', '50680000005@c.us', new Date(NOW.getTime() - 6 * DAY), '100000.00'],
  ]
  for (const [name, chatId, lastSentAt, paid] of rows) {
    const customer = await m.Customer.create({ tenantId, fullName: `Cliente ${name}`, phone: chatId ? `+${chatId.slice(0, 11)}` : null, source: 'web' } as never)
    const account = await m.Receivable.create({ tenantId, customerId: customer.id, number: `F-${name}`, issuedAt: '2026-11-01', dueDate: '2026-11-20', amount: '100000.00', paidAmount: paid, status: paid === '0.00' ? 'open' : 'paid' } as never)
    if (chatId) await m.WahaMessage.create({ tenantId, session: `s-${slug}`, messageId: `${slug}-${++n}`, chatId, text: 'hola', direction: 'in', sender: 'customer', status: 'sent' } as never)
    await m.AgentFollowUp.create({ tenantId, agentCode: 'cobros', entityType: 'receivable', entityId: String(account.id), customerName: `Cliente ${name}`, chatId, attempts: 1, lastSentAt, createdAt: lastSentAt, baseline: '0.00', currency: 'CRC' } as never)
  }
  return tenantId
}

/** Lo que importa del resultado: envíos (chat y texto) y el estado de los seguimientos. */
async function outcome(tenantId: string, sent: number) {
  const followUps = await m.AgentFollowUp.findAll({ where: { tenantId }, order: [['customerName', 'ASC']] })
  return {
    sent,
    outbox: outbox.map((o) => ({ ...o })).sort((a, b) => a.chatId.localeCompare(b.chatId)),
    followUps: followUps.map((f) => ({ name: f.customerName, attempts: f.attempts, lastSentAt: f.lastSentAt.toISOString(), status: f.status, chatId: f.chatId })),
  }
}

test('cobros automático: con o sin la nota en bitácora salen los mismos mensajes, a los mismos chats, sin duplicar', async () => {
  // 1) Bitácora funcionando.
  outbox = []
  const withLog = await scenario('con-bitacora')
  const first = await outcome(withLog, await autoRemind(NOW))
  const notes = await m.AuditLog.findAll({ where: { tenantId: withLog, action: REMINDER_SENT_ACTION } })

  // 2) Bitácora fallando (por ejemplo, la tabla no responde): el envío sigue igual.
  outbox = []
  const original = m.AuditLog.record
  m.AuditLog.record = (async () => { throw new Error('bitácora caída') }) as typeof original
  let second
  let withoutLog = ''
  try {
    withoutLog = await scenario('sin-bitacora')
    second = await outcome(withoutLog, await autoRemind(NOW))
  } finally {
    m.AuditLog.record = original
  }

  assert.equal(first.sent, 2, 'solo A y B: C no le toca, D no tiene chat, E ya pagó')
  assert.deepEqual(first.outbox.map((o) => o.chatId), ['50680000001@c.us', '50680000002@c.us'])
  assert.deepEqual(second, first, 'mismos envíos, chats, textos y seguimientos')
  assert.equal(notes.length, 2, 'una nota por mensaje enviado, ni más ni menos')
  assert.equal(await m.AuditLog.count({ where: { tenantId: withoutLog, action: REMINDER_SENT_ACTION } }), 0)
  assert.equal(await m.AgentFollowUp.count({ where: { tenantId: withLog } }), 5, 'no crea seguimientos')

  // 3) Otra vuelta del reloj al rato: nada se reenvía ni se vuelve a anotar.
  outbox = []
  assert.equal(await autoRemind(new Date(NOW.getTime() + 10 * 60_000)), 0)
  assert.equal(outbox.length, 0)
  assert.equal(await m.AuditLog.count({ where: { tenantId: withLog, action: REMINDER_SENT_ACTION } }), 2)
})

test('trackFollowUp: un envío repetido el mismo día no suma intento, ni seguimiento, ni nota', async () => {
  const tenant = await m.Tenant.create({ slug: 'repetido', name: 'Repetido', status: 'active' } as never)
  const tenantId = String(tenant.id)
  const customer = await m.Customer.create({ tenantId, fullName: 'Cliente R', source: 'web' } as never)
  const account = await m.Receivable.create({ tenantId, customerId: customer.id, number: 'F-R', issuedAt: '2026-11-01', dueDate: '2026-11-20', amount: '50000.00' } as never)
  const entity = { type: 'receivable' as const, id: String(account.id), customerName: 'Cliente R' }
  await trackFollowUp(tenantId, 'cobros', entity, '50681111111@c.us', NOW)
  await trackFollowUp(tenantId, 'cobros', entity, '50681111111@c.us', new Date(NOW.getTime() + 60_000))
  const followUps = await m.AgentFollowUp.findAll({ where: { tenantId } })
  assert.equal(followUps.length, 1)
  assert.equal(followUps[0]!.attempts, 1)
  assert.equal(followUps[0]!.chatId, '50681111111@c.us', 'el chat al que se escribió no cambia')
  assert.equal(await m.AuditLog.count({ where: { tenantId, action: REMINDER_SENT_ACTION } }), 1)
})
