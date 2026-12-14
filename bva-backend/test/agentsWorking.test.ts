import { test, before, after, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { Sequelize } from 'sequelize'
import type { LlmClient } from 'bva-agents'
import { workingLlm, type Json } from './support/workingLlm.js'

/**
 * Los 6 agentes que se pueden probar en el panel (citas, redes, multimedia, rag, cobros e inventario),
 * de punta a punta: sesión → ruta del agente → licencia → puerto de datos de la empresa → herramientas →
 * revisión en código → bitácora. Solo la IA es simulada: consulta los datos con las herramientas y
 * arma el resultado con lo que recibe, como lo haría el modelo real, sin gastar tokens.
 */

process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS ??= '4'
process.env.AGENTS_LLM_API_KEY = ''

const { initModels } = await import('../src/models/index.js')
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')
const { signSessionToken } = await import('../src/utils/jwt.js')
const { setLlmClientForTests, syncAgentCatalog } = await import('../src/services/agentService.js')
const { seedSamples } = await import('../src/scripts/seedSamples.js')

const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(sequelize)

const AGENTS = ['citas', 'redes', 'multimedia', 'rag', 'cobros', 'inventario']
const DAY_MS = 86_400_000
/** Fecha (UTC) de un día relativo a hoy: el seed pone las citas a las 15:00 UTC de ese día. */
const day = (offset: number) => new Date(Date.now() + offset * DAY_MS).toISOString().slice(0, 10)

/* ---------- Empresa de prueba con los datos de la demo ---------- */

let server: Server
let baseUrl = ''
let session = ''
let tenantId = ''

async function api(path: string, body: unknown) {
  const response = await fetch(`${baseUrl}/api${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: session, origin: config.corsOrigins[0] },
    body: JSON.stringify(body),
  })
  return { status: response.status, body: (await response.json()) as { run: Json & { output: Json } } }
}

before(async () => {
  await sequelize.sync({ force: true })
  await syncAgentCatalog()
  const tenant = await m.Tenant.create({ slug: 'clinica-demo', name: 'Clínica Demo', status: 'active' })
  tenantId = String(tenant.id)
  const owner = await m.User.createUser({ tenantId, email: 'duena@demo.cr', password: 'ClaveSegura2026', fullName: 'Dueña', role: 'owner' }, { rounds: 4 })
  // Los mismos datos de ejemplo que reciben las empresas de la demo (citas, catálogo, ventas y cobros).
  await seedSamples(tenant, ['crm', 'appointments', 'commerce'])
  // Una cita sin teléfono, para ver que el agente de citas la separa.
  const noPhone = await m.Customer.create({ tenantId, fullName: 'Carlos Sin Teléfono', source: 'web' })
  const service = await m.Service.findOne({ where: { tenantId } })
  const startsAt = new Date(`${day(2)}T17:30:00Z`)
  await m.Appointment.create({ tenantId, customerId: noPhone.id, serviceId: service!.id, startsAt, endsAt: new Date(startsAt.getTime() + 45 * 60_000), price: '25000.00', status: 'scheduled' })
  for (const code of AGENTS) {
    const agent = await m.Agent.findOne({ where: { code } })
    await m.AgentLicense.create({ tenantId, agentId: agent!.id, activeFrom: new Date(Date.now() - 1000) })
  }
  const opened = await m.Session.start({ kind: 'user', subjectId: String(owner.id), tenantId, ip: '127.0.0.1', userAgent: 'test' })
  session = `${config.session.cookieName}=${signSessionToken({ subjectId: String(owner.id), sessionId: opened.id, kind: 'user', tenantId, role: 'owner' }, opened.expiresAt, config.jwt)}`
  server = createApp().listen(0)
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

after(async () => {
  setLlmClientForTests(null)
  server.close()
  await sequelize.close()
})

beforeEach(() => setLlmClientForTests(workingLlm))

/* ---------- Los 6 agentes trabajando ---------- */

test('citas: prepara un mensaje por cita pendiente con la hora local y separa la que no tiene teléfono', async () => {
  const { status, body } = await api('/agents/appointments/run', { fecha: day(2), canal: 'whatsapp' })
  assert.equal(status, 200)
  const { mensajes, sinContacto } = body.run.output as { mensajes: Json[]; sinContacto: Json[] }
  assert.equal(mensajes.length, 1)
  // Nombre y teléfono salen de la base de datos, no de lo que escribió la IA ('X').
  assert.equal(mensajes[0].cliente, 'José Pérez Mora')
  assert.equal(mensajes[0].telefono, '+50680000002')
  assert.match(String(mensajes[0].mensaje), /09:00/)
  assert.deepEqual(sinContacto.map((n) => n.cliente), ['Carlos Sin Teléfono'])
  assert.equal(body.run.result, 'revisar', 'una cita sin teléfono pide que alguien la confirme')
})

test('cobros: un recordatorio por cuenta vencida con el saldo exacto y el total calculado en código', async () => {
  const { status, body } = await api('/agents/collections/run', { diasPorVencer: 5, limite: 20 })
  assert.equal(status, 200)
  const out = body.run.output as { recordatorios: Json[]; totalVencidoCRC: number }
  assert.equal(out.recordatorios.length, 1)
  assert.equal(out.recordatorios[0].cliente, 'José Pérez Mora')
  assert.equal(out.recordatorios[0].tono, 'amable')
  assert.match(String(out.recordatorios[0].mensaje), /84000/)
  assert.equal(out.totalVencidoCRC, 84000, 'el total no depende de la IA (entregó 0)')
  assert.equal(body.run.result, 'ok')
})

test('inventario: calcula en código qué reponer y qué está quieto', async () => {
  const { status, body } = await api('/agents/inventory/run', { dias: 30, diasCobertura: 15 })
  assert.equal(status, 200)
  const out = body.run.output as { reponer: Json[]; sinMovimiento: Json[] }
  // La IA entregó listas vacías: las cifras salen de las ventas reales (2 bolsas de café en 30 días).
  assert.deepEqual(out.reponer, [])
  assert.deepEqual(out.sinMovimiento.map((p) => p.sku).sort(), ['CAF-1KG', 'TAZ-01'])
  assert.equal(body.run.result, 'ok')
})

test('rag: responde con un servicio real del catálogo y cita la fuente', async () => {
  const { status, body } = await api('/agents/rag/ask', { pregunta: '¿Cuánto cuesta una limpieza dental?' })
  assert.equal(status, 200)
  assert.deepEqual(body.run.output.fuentes, ['Limpieza dental'])
  assert.equal(body.run.output.sinInformacion, false)
  assert.equal(body.run.result, 'ok')
})

test('redes: entrega la cantidad pedida por red y queda para aprobación', async () => {
  const { status, body } = await api('/agents/social/run', { tema: 'Limpieza de diciembre', redes: ['facebook', 'instagram'], tono: 'cercano', cantidad: 2 })
  assert.equal(status, 200)
  const posts = body.run.output.publicaciones as Json[]
  assert.deepEqual(posts.map((p) => p.red), ['facebook', 'facebook', 'instagram', 'instagram'])
  assert.deepEqual(posts[0].hashtags, ['#CostaRica'])
  assert.equal(body.run.result, 'revisar', 'nada se publica sin aprobación')
})

test('multimedia: arma la pieza con guion para video corto y queda para aprobación', async () => {
  const { status, body } = await api('/agents/media/run', { objetivo: 'Promocionar la limpieza dental de diciembre', formato: 'video_corto', publico: 'Familias' })
  assert.equal(status, 200)
  assert.match(String(body.run.output.guion), /Escena 1/)
  assert.equal(body.run.result, 'revisar')
})

test('cada ejecución queda en la bitácora de la empresa con sus tokens', async () => {
  const runs = await m.AgentRun.findAll({ where: { tenantId } })
  const agents = await m.Agent.findAll()
  const codeOf = new Map(agents.map((a) => [String(a.id), a.code]))
  assert.deepEqual([...new Set(runs.map((r) => codeOf.get(String(r.agentId))))].sort(), [...AGENTS].sort())
  assert.ok(runs.every((r) => r.promptTokens > 0 && r.result !== 'error'))
})

/* ---------- La revisión en código atrapa a una IA que se equivoca ---------- */

test('si la IA pone un saldo equivocado, el cobro no sale como bueno', async () => {
  const careless: LlmClient = {
    async chat(request) {
      const reply = await workingLlm.chat(request)
      const call = reply.message.tool_calls?.[0]
      if (call?.function.name === 'entregar_resultado') {
        const out = JSON.parse(call.function.arguments) as { recordatorios: Json[] }
        for (const r of out.recordatorios) r.mensaje = 'Tiene un saldo pendiente de 1000 colones.'
        call.function.arguments = JSON.stringify(out)
      }
      return reply
    },
  }
  setLlmClientForTests(careless)
  const { status, body } = await api('/agents/collections/run', { diasPorVencer: 5, limite: 20 })
  assert.equal(status, 200)
  assert.equal(body.run.result, 'revisar')
})
