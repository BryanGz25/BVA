import { test, before, after, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { Sequelize } from 'sequelize'
import type { LlmClient, LlmResponse } from 'bva-agents'

process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS ??= '4'
process.env.AGENTS_LLM_API_KEY = ''

const { initModels } = await import('../src/models/index.js')
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')
const { signSessionToken } = await import('../src/utils/jwt.js')
const { generateAgentToken, parseAgentToken, agentTokenMatches } = await import('../src/utils/agentToken.js')
const { setLlmClientForTests, syncAgentCatalog } = await import('../src/services/agentService.js')
const { createAgentDataPort } = await import('../src/services/agentDataPort.js')

const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(sequelize)

/* ---------- IA simulada ---------- */

const invoice = {
  esFactura: true,
  proveedor: { nombre: 'Distribuidora Sol', identificacion: null },
  numero: '00100001010000000123',
  clave: null,
  fecha: '2026-11-20',
  moneda: 'CRC',
  lineas: [],
  subtotal: 10000,
  impuesto: 1300,
  total: 11300,
  observaciones: '',
}
let finalOutput: Record<string, unknown> = invoice
let llmCalls = 0
const fakeLlm: LlmClient = {
  async chat(): Promise<LlmResponse> {
    llmCalls++
    return {
      message: { content: null, tool_calls: [{ id: 'x', type: 'function', function: { name: 'entregar_resultado', arguments: JSON.stringify(finalOutput) } }] },
      usage: { promptTokens: 100, completionTokens: 50, cacheHitTokens: 60 },
    }
  },
}

/* ---------- Datos y servidor ---------- */

let server: Server
let baseUrl = ''
const ids = {} as Record<'clinic' | 'hotel' | 'owner' | 'collab' | 'viewer' | 'hotelOwner', string>
let ownerSession = ''
let collabSession = ''
let viewerSession = ''
let hotelSession = ''

/** Abre una sesión real en el servidor y devuelve la cookie (nombre=valor), como tras iniciar sesión. */
async function sessionCookie(id: unknown, tenantId: unknown, role: string): Promise<string> {
  const session = await m.Session.start({ kind: 'user', subjectId: String(id), tenantId: String(tenantId), ip: '127.0.0.1', userAgent: 'test' })
  const token = signSessionToken({ subjectId: String(id), sessionId: session.id, kind: 'user', tenantId: String(tenantId), role }, session.expiresAt, config.jwt)
  return `${config.session.cookieName}=${token}`
}

/** La plataforma usa la cookie (y el navegador manda Origin); n8n usa el token de agente en la cabecera. */
const authHeaders = (auth?: string): Record<string, string> =>
  !auth ? {} : auth.startsWith('bva_agt_') ? { authorization: `Bearer ${auth}` } : { cookie: auth, origin: config.corsOrigins[0] }

async function api(method: string, path: string, { auth, body }: { auth?: string; body?: unknown } = {}) {
  const response = await fetch(`${baseUrl}/api${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...authHeaders(auth) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await response.text()
  return { status: response.status, body: text ? JSON.parse(text) : null }
}

const license = async (tenantId: string, code: string, extra: Record<string, unknown> = {}) => {
  const agent = await m.Agent.findOne({ where: { code } })
  return m.AgentLicense.create({ tenantId, agentId: agent!.id, activeFrom: new Date(Date.now() - 1000), ...extra })
}

before(async () => {
  await sequelize.sync({ force: true })
  await syncAgentCatalog()
  const clinic = await m.Tenant.create({ slug: 'clinica-vida', name: 'Clínica Vida', status: 'active' })
  const hotel = await m.Tenant.create({ slug: 'cabinas-arenal', name: 'Cabinas Arenal', status: 'active' })
  const user = (tenantId: number | string, email: string, role: string) =>
    m.User.createUser({ tenantId, email, password: 'ClaveSegura2026', fullName: 'Persona', role }, { rounds: 4 })
  const owner = await user(clinic.id, 'duena@clinica.cr', 'owner')
  const collab = await user(clinic.id, 'colab@clinica.cr', 'agent')
  const viewer = await user(clinic.id, 'auditor@clinica.cr', 'viewer')
  const hotelOwner = await user(hotel.id, 'dueno@hotel.cr', 'owner')
  Object.assign(ids, {
    clinic: String(clinic.id), hotel: String(hotel.id), owner: String(owner.id), collab: String(collab.id),
    viewer: String(viewer.id), hotelOwner: String(hotelOwner.id),
  })
  ownerSession = await sessionCookie(ids.owner, ids.clinic, 'owner')
  collabSession = await sessionCookie(ids.collab, ids.clinic, 'agent')
  viewerSession = await sessionCookie(ids.viewer, ids.clinic, 'viewer')
  hotelSession = await sessionCookie(ids.hotelOwner, ids.hotel, 'owner')
  await license(ids.clinic, 'facturas')
  await license(ids.clinic, 'redes')
  await license(ids.clinic, 'cumplimiento')

  server = createApp().listen(0)
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

after(async () => {
  server.close()
  await sequelize.close()
})

beforeEach(() => {
  setLlmClientForTests(fakeLlm)
  finalOutput = invoice
})

const runInvoice = (auth: string) => api('POST', '/agents/invoices/run', { auth, body: { correo: 'Factura 00100001010000000123 de Distribuidora Sol, total 11300' } })

/* ---------- Tokens de agente ---------- */

test('los tokens de agente son aleatorios, tienen formato fijo y se guardan solo como hash', () => {
  const a = generateAgentToken()
  const b = generateAgentToken()
  assert.notEqual(a.token, b.token)
  assert.match(a.token, /^bva_agt_[0-9a-f]{8}_[A-Za-z0-9_-]{43}$/)
  assert.equal(parseAgentToken(a.token), a.prefix)
  assert.equal(parseAgentToken('bva_agt_xyz'), null)
  assert.ok(agentTokenMatches(a.token, a.tokenHash))
  assert.ok(!agentTokenMatches(b.token, a.tokenHash))
  assert.ok(!a.tokenHash.includes(a.token))
})

/* ---------- Catálogo y ejecución con sesión ---------- */

test('el catálogo se crea al arrancar y exige credencial', async () => {
  assert.equal(await m.Agent.count(), 16)
  assert.equal((await api('GET', '/agents')).status, 401)
  const { status, body } = await api('GET', '/agents', { auth: ownerSession })
  assert.equal(status, 200)
  // Los 16 menos el interno de BVA, que una empresa cliente no ve.
  assert.equal(body.agents.length, 15)
  assert.ok(!body.agents.some((a: { code: string }) => a.code === 'seguimiento'))
  const facturas = body.agents.find((a: { code: string }) => a.code === 'facturas')
  assert.deepEqual([facturas.licensed, facturas.canRun], [true, true])
  // El panel arma el formulario con esto: nadie escribe JSON.
  assert.equal(facturas.form[0].name, 'correo')
  assert.equal(facturas.form[0].kind, 'textarea')
  const rag = body.agents.find((a: { code: string }) => a.code === 'rag')
  assert.deepEqual([rag.licensed, rag.canRun], [false, false])
})

test('el dueño ejecuta un agente con licencia y queda en la bitácora', async () => {
  const before = llmCalls
  const { status, body } = await runInvoice(ownerSession)
  assert.equal(status, 200)
  assert.equal(body.run.result, 'ok')
  assert.equal(body.run.agent, 'facturas')
  assert.equal(body.run.trigger, 'user')
  assert.equal(body.run.userId, ids.owner)
  assert.deepEqual(body.run.output, invoice)
  assert.equal(llmCalls, before + 1)
  const saved = await m.AgentRun.findByPk(body.run.id)
  assert.equal(String(saved?.tenantId), ids.clinic)
  assert.equal(saved?.promptTokens, 100)
  assert.equal(saved?.cacheHitTokens, 60)
})

test('sin licencia vigente responde 402 y no llama a la IA', async () => {
  const before = llmCalls
  assert.equal((await api('POST', '/agents/rag/ask', { auth: ownerSession, body: { pregunta: '¿Horario?' } })).status, 402)
  assert.equal((await runInvoice(hotelSession)).status, 402)
  assert.equal(llmCalls, before)
})

test('respeta la matriz de permisos por rol', async () => {
  await license(ids.clinic, 'analista')
  const analytics = { pregunta: '¿Cómo vamos?', desde: '2026-11-01', hasta: '2026-11-30' }
  assert.equal((await api('POST', '/agents/analytics/run', { auth: collabSession, body: analytics })).status, 403)
  assert.equal((await runInvoice(viewerSession)).status, 403)
  finalOutput = { respuesta: 'Todo en orden', riesgos: [], referencias: [], requiereRevisionLegal: false }
  assert.equal((await api('POST', '/agents/compliance/run', { auth: viewerSession, body: { consulta: '¿Cumplimos la ley 8968?' } })).status, 200)
})

test('valida la entrada, el agente y la configuración de la IA', async () => {
  assert.equal((await api('POST', '/agents/invoices/run', { auth: ownerSession, body: { correo: 'corto' } })).status, 400)
  assert.equal((await api('POST', '/agents/no-existe/run', { auth: ownerSession, body: {} })).status, 404)
  setLlmClientForTests(null)
  const { status, body } = await runInvoice(ownerSession)
  assert.equal(status, 503)
  assert.match(body.error, /no están configurados/)
})

test('una falla del proveedor responde 502 y también queda en la bitácora', async () => {
  setLlmClientForTests({ chat: async () => { throw new Error('caído') } })
  const { status, body } = await runInvoice(ownerSession)
  assert.equal(status, 502)
  assert.equal(body.run.result, 'error')
  assert.doesNotMatch(body.run.error, /caído/)
})

test('Atención reserva el contacto verificado al canal autenticado, incluso con un token del agente', async () => {
  await license(ids.clinic, 'atencion')
  const scoped = await api('POST', '/agent-tokens', {
    auth: ownerSession, body: { name: 'Atención de prueba', agents: ['atencion'] },
  })
  assert.equal(scoped.status, 201)
  const input = {
    mensaje: 'Quisiera consultar mis citas',
    canal: 'whatsapp',
    contactoVerificado: { telefono: '+50688881234' },
  }
  const before = llmCalls
  const runs = await m.AgentRun.count()
  for (const auth of [ownerSession, scoped.body.token as string]) {
    const response = await api('POST', '/agents/support/run', { auth, body: input })
    assert.equal(response.status, 400)
    assert.match(response.body.error, /canal de atención autenticado/)
  }
  assert.equal((await api('POST', '/agents/atencion/run', { auth: ownerSession, body: input })).status, 400)
  assert.equal(llmCalls, before)
  assert.equal(await m.AgentRun.count(), runs)

  finalOutput = {
    respuesta: 'Una persona de la empresa puede confirmarle la cita.', intencion: 'cita',
    escalar: true, motivoEscalamiento: 'El canal requiere confirmación humana', prospectoId: null,
  }
  let tools: string[] = []
  setLlmClientForTests({
    async chat(request) {
      tools = request.tools.map((tool) => tool.function.name)
      return fakeLlm.chat(request)
    },
  })
  const declared = await api('POST', '/agents/support/run', {
    auth: scoped.body.token,
    body: { mensaje: input.mensaje, canal: input.canal, contacto: input.contactoVerificado },
  })
  assert.equal(declared.status, 200)
  assert.equal(declared.body.run.result, 'revisar')
  assert.ok(tools.includes('registrar_prospecto'))
  assert.ok(!tools.includes('buscar_clientes') && !tools.includes('citas_de_cliente'))
})

/* ---------- Tokens desde la plataforma ---------- */

test('el dueño crea un token y el agente trabaja solo con él, dentro de su alcance', async () => {
  const created = await api('POST', '/agent-tokens', { auth: ownerSession, body: { name: 'n8n facturas', agents: ['facturas'], expiresInDays: 30 } })
  assert.equal(created.status, 201)
  const token = created.body.token as string
  assert.match(token, /^bva_agt_/)
  assert.equal(created.body.agentToken.tokenHash, undefined)

  const run = await runInvoice(token)
  assert.equal(run.status, 200)
  assert.equal(run.body.run.trigger, 'token')
  assert.equal(run.body.run.userId, null)
  assert.equal(run.body.run.tokenId, created.body.agentToken.id)

  // Fuera de su alcance.
  assert.equal((await api('POST', '/agents/social/run', { auth: token, body: { tema: 'Navidad' } })).status, 403)
  // Un token no sirve para el resto de la API.
  assert.equal((await api('GET', '/auth/me', { auth: token })).status, 401)
  assert.equal((await api('GET', '/agent-tokens', { auth: token })).status, 401)
  // El catálogo solo muestra lo que el token puede usar.
  const list = await api('GET', '/agents', { auth: token })
  assert.deepEqual(list.body.agents.map((a: { code: string }) => a.code), ['facturas'])

  const tokens = await api('GET', '/agent-tokens', { auth: ownerSession })
  assert.ok(tokens.body.agentTokens[0].lastUsedAt)
})

test('un token revocado, vencido, alterado o de otra forma no sirve', async () => {
  const created = await api('POST', '/agent-tokens', { auth: ownerSession, body: { name: 'temporal', agents: ['facturas'] } })
  const token = created.body.token as string
  assert.equal((await api('DELETE', `/agent-tokens/${created.body.agentToken.id}`, { auth: ownerSession })).status, 204)
  assert.equal((await runInvoice(token)).status, 401)

  const expired = await api('POST', '/agent-tokens', { auth: ownerSession, body: { name: 'vence', agents: ['facturas'] } })
  await m.AgentToken.update({ expiresAt: new Date(Date.now() - 1000) }, { where: { id: expired.body.agentToken.id } })
  assert.equal((await runInvoice(expired.body.token)).status, 401)

  const live = await api('POST', '/agent-tokens', { auth: ownerSession, body: { name: 'vivo', agents: ['facturas'] } })
  const tampered = live.body.token.slice(0, -1) + (live.body.token.endsWith('A') ? 'B' : 'A')
  assert.equal((await runInvoice(tampered)).status, 401)
  assert.equal((await runInvoice('bva_agt_nada')).status, 401)
})

test('solo owner o admin crean tokens, y solo para agentes que su rol puede usar', async () => {
  assert.equal((await api('POST', '/agent-tokens', { auth: collabSession, body: { name: 'x', agents: ['facturas'] } })).status, 403)
  assert.equal((await api('POST', '/agent-tokens', { auth: ownerSession, body: { name: 'x', agents: ['inventado'] } })).status, 400)
  assert.equal((await api('POST', '/agent-tokens', { auth: ownerSession, body: { name: 'x', agents: [] } })).status, 400)
  assert.equal((await api('POST', '/agent-tokens', { auth: ownerSession, body: { name: 'x', agents: ['facturas'], expiresInDays: 999 } })).status, 400)
})

test('los tokens de una empresa no se ven ni se revocan desde otra', async () => {
  const created = await api('POST', '/agent-tokens', { auth: ownerSession, body: { name: 'privado', agents: ['facturas'] } })
  const hotelTokens = await api('GET', '/agent-tokens', { auth: hotelSession })
  assert.equal(hotelTokens.body.agentTokens.length, 0)
  assert.equal((await api('DELETE', `/agent-tokens/${created.body.agentToken.id}`, { auth: hotelSession })).status, 404)
})

/* ---------- Bitácora y aprobación ---------- */

test('la bitácora respeta empresa y rol, y la aprobación solo aplica a "revisar"', async () => {
  await runInvoice(collabSession)
  finalOutput = { publicaciones: [{ red: 'facebook', texto: 'Hola', hashtags: [], horaSugerida: 'lunes 18:00', ideaVisual: 'Foto' }] }
  const social = await api('POST', '/agents/social/run', { auth: ownerSession, body: { tema: 'Navidad' } })
  assert.equal(social.body.run.result, 'revisar')

  const all = await api('GET', '/agent-runs', { auth: ownerSession })
  const mine = await api('GET', '/agent-runs', { auth: collabSession })
  const audit = await api('GET', '/agent-runs?result=revisar', { auth: viewerSession })
  const other = await api('GET', '/agent-runs', { auth: hotelSession })
  assert.ok(all.body.runs.length > mine.body.runs.length)
  assert.ok(mine.body.runs.every((r: { userId: string }) => r.userId === ids.collab))
  assert.ok(audit.body.runs.length >= 1 && audit.body.runs.every((r: { result: string }) => r.result === 'revisar'))
  assert.ok(audit.body.runs.every((r: object) => !Object.hasOwn(r, 'output')))
  assert.equal(other.body.runs.length, 0)
  assert.equal((await api('GET', '/agent-runs?result=malo', { auth: ownerSession })).status, 400)

  const id = social.body.run.id
  assert.equal((await api('POST', `/agent-runs/${id}/approve`, { auth: viewerSession })).status, 403)
  assert.equal((await api('POST', `/agent-runs/${id}/approve`, { auth: hotelSession })).status, 404)
  const approved = await api('POST', `/agent-runs/${id}/approve`, { auth: ownerSession })
  assert.equal(approved.status, 200)
  assert.equal(approved.body.run.approvedBy, ids.owner)
  assert.equal((await api('POST', `/agent-runs/${id}/approve`, { auth: ownerSession })).status, 409)
  const okRun = all.body.runs.find((r: { result: string }) => r.result === 'ok')
  assert.equal((await api('POST', `/agent-runs/${okRun.id}/approve`, { auth: ownerSession })).status, 409)
})

/* ---------- Datos que ven los agentes ---------- */

test('el puerto de datos solo ve la empresa de la ejecución', async () => {
  await m.Customer.create({ tenantId: ids.clinic, fullName: 'Laura Mora', phone: '+50688881234' })
  await m.Customer.create({ tenantId: ids.hotel, fullName: 'Laura Hotel', phone: '+50677771234' })
  const clinicPort = createAgentDataPort(ids.clinic)
  const found = await clinicPort.findCustomers('Laura', 5)
  assert.deepEqual(found.map((c) => c.fullName), ['Laura Mora'])
  assert.equal((await clinicPort.findCustomers('100%', 5)).length, 0)

  const customer = await m.Customer.findOne({ where: { tenantId: ids.clinic } })
  const order = (status: string, subtotal: string, tax: string, total: string, orderNumber: string) =>
    m.Order.create({ tenantId: ids.clinic, customerId: customer!.id, orderNumber, status: status as 'paid', subtotal, tax, total })
  await order('paid', '100.10', '13.01', '113.11', 'A-1')
  await order('delivered', '0.20', '0.03', '0.23', 'A-2')
  await order('cancelled', '50.00', '6.50', '56.50', 'A-3')
  const sales = await clinicPort.salesSummary(new Date(Date.now() - 86_400_000), new Date(Date.now() + 86_400_000))
  assert.equal(sales.orders, 3)
  assert.equal(sales.paidTotal, '113.34')
  assert.equal(sales.paidTax, '13.04')
  assert.deepEqual(sales.byStatus, { paid: 1, delivered: 1, cancelled: 1 })

  const lead = await clinicPort.createLead({ fullName: 'Nuevo', source: 'whatsapp', notes: 'Quiere limpieza' })
  const saved = await m.Lead.findByPk(lead.id)
  assert.equal(String(saved?.tenantId), ids.clinic)
  assert.match(String(saved?.notes), /Agente de atención/)
})

test('CSRF: con la cookie de sesión se exige Origin; con token de agente no hace falta', async () => {
  const post = (headers: Record<string, string>) =>
    fetch(`${baseUrl}/api/agents/invoices/run`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: '{}' })
  assert.equal((await post({ cookie: ownerSession })).status, 403)
  assert.equal((await post({ cookie: ownerSession, origin: 'https://atacante.example' })).status, 403)
  // Un token falso no pasa por la exención: llega a la verificación y se rechaza.
  assert.equal((await post({ authorization: 'Bearer bva_agt_falso' })).status, 401)
})
