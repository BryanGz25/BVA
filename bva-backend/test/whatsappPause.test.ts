import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { Sequelize } from 'sequelize'
import type { ChatRequest, LlmClient, LlmResponse } from 'bva-agents'

process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS ??= '4'
process.env.AGENTS_LLM_API_KEY = ''
process.env.WAHA_WEBHOOK_SECRET = ''

const { initModels } = await import('../src/models/index.js')
const { parseWaha } = await import('../src/config/waha.js')
const { setLlmClientForTests, syncAgentCatalog } = await import('../src/services/agentService.js')
const { processWahaMessage } = await import('../src/services/wahaService.js')
const { listChats } = await import('../src/services/wahaChats.js')
const { setBotPaused } = await import('../src/services/wahaOutbox.js')
const { WAHA_APPOINTMENT_NOTE, WAHA_HOLDING_TEXT } = await import('bva-agents')

/**
 * Paso 4: el bot de WhatsApp escala menos y no se queda en pausa para siempre. La pausa que puso la
 * IA vence a las 2 horas si ninguna persona respondió; una cita no se escala; una queja sí.
 */

const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(sequelize)
const waha = parseWaha({ secret: 'clave-hmac-de-waha-para-las-pruebas-pausa', sessions: 'clinica:clinica-pausa,tienda:tienda-pausa', baseUrl: 'http://waha:3000', apiKey: 'k' }, false)!
const sent: Array<{ session: string; chatId: string; text: string }> = []
const sender = { sendText: async (msg: { session: string; chatId: string; text: string }) => void sent.push(msg) }
const HOUR = 3_600_000
const ids: Record<'clinica' | 'tienda', string> = { clinica: '', tienda: '' }
let seq = 0

const deliver = (output: Record<string, unknown>): LlmResponse => ({
  message: { content: null, tool_calls: [{ id: `f${++seq}`, type: 'function', function: { name: 'entregar_resultado', arguments: JSON.stringify(output) } }] },
  usage: { promptTokens: 1, completionTokens: 1, cacheHitTokens: 0 },
})
const answer = (output: Record<string, unknown>) => ({ respuesta: 'Con gusto', intencion: 'consulta', escalar: false, motivoEscalamiento: null, prospectoId: null, ...output })
/** IA de prueba: entrega siempre lo mismo. */
const always = (output: Record<string, unknown>): LlmClient => ({ chat: async () => deliver(answer(output)) })

/** IA de prueba ante una cita: primero escala (lo que hacía antes); corregida, registra el prospecto y responde. */
const appointmentLlm = (requests: ChatRequest[]): LlmClient => ({
  async chat(request) {
    requests.push(request)
    if (requests.length === 1) {
      return deliver(answer({ respuesta: 'Le paso con una persona.', intencion: 'cita', escalar: true, motivoEscalamiento: 'Pide una cita' }))
    }
    if (requests.length === 2) {
      return {
        message: { content: null, tool_calls: [{ id: `p${++seq}`, type: 'function', function: { name: 'registrar_prospecto', arguments: JSON.stringify({ nombre: 'Laura', correo: null, telefono: null, origen: 'whatsapp', nota: 'Limpieza dental' }) } }] },
        usage: { promptTokens: 1, completionTokens: 1, cacheHitTokens: 0 },
      }
    }
    // El id del prospecto que devolvió la herramienta.
    const lead = request.messages.filter((msg) => msg.role === 'tool').map((msg) => /"id":"?(\d+)/.exec(String(msg.content))?.[1]).find(Boolean) ?? null
    return deliver(answer({ respuesta: 'Anoté su interés en la limpieza dental. Una persona de la clínica le confirma el horario.', intencion: 'cita', prospectoId: lead }))
  },
})

async function setup(slug: 'clinica' | 'tienda', modules: string[]) {
  const tenant = await m.Tenant.create({ slug: `${slug}-pausa`, name: slug, status: 'active' })
  for (const moduleKey of ['ai_agents', ...modules]) await m.TenantModule.create({ tenantId: tenant.id, moduleKey, enabled: true })
  const agent = await m.Agent.findOne({ where: { code: 'atencion' } })
  await m.AgentLicense.create({ tenantId: tenant.id, agentId: agent!.id, activeFrom: new Date(Date.now() - 1000) })
  ids[slug] = String(tenant.id)
}

before(async () => {
  await sequelize.sync({ force: true })
  await syncAgentCatalog()
  await setup('clinica', ['crm'])
  await setup('tienda', [])
})

after(async () => {
  setLlmClientForTests(null)
  await sequelize.close()
})

/** Un mensaje del cliente, guardado como lo guarda el webhook, y procesado por el bot. */
async function customerSays(slug: 'clinica' | 'tienda', chatId: string, text = 'Hola') {
  const message = { tenantId: ids[slug], messageId: `in-${++seq}`, session: slug, chatId, text }
  await m.WahaMessage.create(message)
  const before = sent.length
  await processWahaMessage(waha, message, sender)
  const row = await m.WahaMessage.findOne({ where: { messageId: message.messageId } })
  return { row: row!, replies: sent.slice(before).map((s) => s.text) }
}
const pausedRow = (slug: 'clinica' | 'tienda', chatId: string) => m.WahaChat.findOne({ where: { tenantId: ids[slug], chatId } })
/** Mueve el inicio de la pausa al pasado (la prueba no espera 2 horas). */
const pausedHoursAgo = async (slug: 'clinica' | 'tienda', chatId: string, hours: number) =>
  m.WahaChat.update({ pausedAt: new Date(Date.now() - hours * HOUR) }, { where: { tenantId: ids[slug], chatId } })

test('una queja sí escala: aviso de espera, bot en pausa y nota para la persona', async () => {
  const chatId = '50670000001@c.us'
  setLlmClientForTests(always({ respuesta: 'Lamentamos lo ocurrido.', intencion: 'queja', escalar: true, motivoEscalamiento: 'Queja por la atención' }))
  const { row, replies } = await customerSays('clinica', chatId, 'Me atendieron muy mal')
  assert.equal(row.status, 'review')
  assert.equal(row.botNote, 'Queja por la atención')
  assert.deepEqual(replies, [WAHA_HOLDING_TEXT])
  const chat = await pausedRow('clinica', chatId)
  assert.equal(chat?.botPaused, true)
  assert.equal(chat?.pausedBy, null, 'la pausó la IA')
  assert.ok(chat?.pausedAt, 'guarda cuándo empezó')
})

test('la pausa de la IA vence a las 2 horas si nadie respondió: el bot vuelve a contestar', async () => {
  const chatId = '50670000002@c.us'
  setLlmClientForTests(always({ respuesta: 'Lo revisamos.', intencion: 'queja', escalar: true, motivoEscalamiento: 'Queja' }))
  await customerSays('clinica', chatId, 'Tengo una queja')

  // A la hora y media sigue en pausa.
  await pausedHoursAgo('clinica', chatId, 1.5)
  setLlmClientForTests(always({ respuesta: 'Abrimos de 8 a 5.' }))
  assert.equal((await customerSays('clinica', chatId, '¿Siguen ahí?')).row.status, 'disabled')

  // Pasadas las 2 horas, sin respuesta de una persona, el bot contesta y la pausa se levanta.
  await pausedHoursAgo('clinica', chatId, 2.1)
  const { row, replies } = await customerSays('clinica', chatId, '¿A qué hora abren?')
  assert.equal(row.status, 'sent', String(row.botNote))
  assert.deepEqual(replies, ['Abrimos de 8 a 5.'])
  assert.equal((await pausedRow('clinica', chatId))?.botPaused, false)
})

test('la pausa no vence si una persona ya respondió en ese chat', async () => {
  const chatId = '50670000003@c.us'
  setLlmClientForTests(always({ respuesta: 'Lo revisamos.', intencion: 'queja', escalar: true, motivoEscalamiento: 'Queja' }))
  await customerSays('clinica', chatId, 'Tengo una queja')
  await pausedHoursAgo('clinica', chatId, 3)
  // Una persona respondió desde el teléfono de la empresa 10 minutos después de la pausa (hace 2 h 50 min).
  const reply = await m.WahaMessage.create({ tenantId: ids.clinica, messageId: `tel-${++seq}`, session: 'clinica', chatId, text: 'Hola, le atiendo yo', direction: 'out', sender: 'phone', status: 'sent' })
  await m.WahaMessage.update({ createdAt: new Date(Date.now() - 2.83 * HOUR) }, { where: { id: reply.id }, silent: true })

  setLlmClientForTests(always({ respuesta: 'No debería salir.' }))
  const { row, replies } = await customerSays('clinica', chatId, 'Gracias')
  assert.equal(row.status, 'disabled')
  assert.deepEqual(replies, [])
  assert.equal((await pausedRow('clinica', chatId))?.botPaused, true)
  assert.equal((await listChats(ids.clinica)).find((c) => c.chatId === chatId)?.botPaused, true)
})

test('la pausa que puso una persona desde el panel no vence sola', async () => {
  const chatId = '50670000004@c.us'
  await m.WahaMessage.create({ tenantId: ids.clinica, messageId: `in-${++seq}`, session: 'clinica', chatId, text: 'Hola', status: 'sent' })
  const user = await m.User.createUser({ tenantId: ids.clinica, email: 'colab@clinica-pausa.cr', password: 'ClaveSegura2026', fullName: 'Colab', role: 'agent' }, { rounds: 4 })
  await setBotPaused(ids.clinica, chatId, true, user.id)
  await pausedHoursAgo('clinica', chatId, 30)
  setLlmClientForTests(always({ respuesta: 'No debería salir.' }))
  assert.equal((await customerSays('clinica', chatId)).row.status, 'disabled')
})

test('el bot no habla encima de una persona que escribe desde el teléfono; al reanudarlo vuelve', async () => {
  const chatId = '50670000005@c.us'
  await m.WahaMessage.create({ tenantId: ids.clinica, messageId: `tel-${++seq}`, session: 'clinica', chatId, text: 'Hola, soy Marta de la clínica', direction: 'out', sender: 'phone', status: 'sent' })
  setLlmClientForTests(always({ respuesta: 'Abrimos de 8 a 5.' }))
  const quiet = await customerSays('clinica', chatId, '¿A qué hora abren?')
  assert.equal(quiet.row.status, 'disabled')
  assert.deepEqual(quiet.replies, [])

  // Si alguien reanuda el bot desde el panel, lo escrito antes ya no lo calla.
  await new Promise((resolve) => setTimeout(resolve, 5))
  await setBotPaused(ids.clinica, chatId, false, null)
  const back = await customerSays('clinica', chatId, '¿Y los sábados?')
  assert.equal(back.row.status, 'sent')
})

test('una petición de cita no escala: registra el prospecto, avisa que una persona confirma y queda en la bandeja sin pausar el bot', async () => {
  const chatId = '50670000006@c.us'
  const requests: ChatRequest[] = []
  setLlmClientForTests(appointmentLlm(requests))
  const { row, replies } = await customerSays('clinica', chatId, '¿Me puede dar cita para una limpieza dental el viernes?')
  assert.equal(row.status, 'sent', String(row.botNote))
  assert.equal(row.intent, 'cita')
  assert.equal(row.botNote, WAHA_APPOINTMENT_NOTE)
  assert.deepEqual(replies, ['Anoté su interés en la limpieza dental. Una persona de la clínica le confirma el horario.'])
  // La IA escaló y la verificación la corrigió: no escalar y registrar el prospecto.
  assert.match(JSON.stringify(requests[1]!.messages), /no se escala/)
  const lead = await m.Lead.findOne({ where: { tenantId: ids.clinica } })
  assert.match(String(lead?.notes), /Limpieza dental/)
  assert.equal(lead?.phone, '+50670000006', 'el número verificado del chat')
  assert.equal(await m.WahaChat.count({ where: { tenantId: ids.clinica, chatId, botPaused: true } }), 0, 'el bot no se pausa')
  // En la bandeja aparece por atender (una persona confirma el horario).
  assert.equal((await listChats(ids.clinica)).find((c) => c.chatId === chatId)?.toAttend, 1)

  // El siguiente mensaje lo sigue contestando el bot.
  setLlmClientForTests(always({ respuesta: 'Con gusto.' }))
  assert.equal((await customerSays('clinica', chatId, 'Gracias')).row.status, 'sent')
})

test('sin el módulo CRM, una cita tampoco escala: responde que una persona confirma y queda en la bandeja', async () => {
  const chatId = '50670000007@c.us'
  const requests: ChatRequest[] = []
  setLlmClientForTests({
    async chat(request) {
      requests.push(request)
      return deliver(answer({ respuesta: 'Una persona de la tienda le confirma el horario.', intencion: 'cita' }))
    },
  })
  const { row, replies } = await customerSays('tienda', chatId, 'Quiero una cita para el sábado')
  assert.equal(row.status, 'sent', String(row.botNote))
  assert.equal(row.botNote, WAHA_APPOINTMENT_NOTE)
  assert.equal(replies.length, 1)
  assert.equal(requests.length, 1, 'no le pide registrar un prospecto: no tiene la herramienta')
  assert.ok(!JSON.stringify(requests[0]!.tools).includes('registrar_prospecto'))
  assert.equal(await m.Lead.count({ where: { tenantId: ids.tienda } }), 0)
  assert.equal((await listChats(ids.tienda)).find((c) => c.chatId === chatId)?.toAttend, 1)
})
