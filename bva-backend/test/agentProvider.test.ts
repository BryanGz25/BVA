import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { execFileSync } from 'node:child_process'
import { Sequelize } from 'sequelize'
import { createLlmClient } from 'bva-agents'

process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS ??= '4'
process.env.AGENTS_LLM_API_KEY = ''
// Que el logger escriba también los avisos: así se revisa que ninguno trae el prompt.
process.env.LOG_LEVEL = 'debug'

const { initModels } = await import('../src/models/index.js')
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')
const { signSessionToken } = await import('../src/utils/jwt.js')
const { setLlmClientForTests, syncAgentCatalog } = await import('../src/services/agentService.js')

const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(sequelize)

/** Texto privado que viaja en la petición a la IA: no debe aparecer en logs ni en la bitácora. */
const SECRET_TEXT = 'Factura 00100001010000000123 de Cliente Confidencial Pérez, cédula 1-1111-1111, total 11300'

let server: Server
let baseUrl = ''
let cookie = ''
let tenantId = ''
let requestBodies: string[] = []

before(async () => {
  await sequelize.sync({ force: true })
  await syncAgentCatalog()
  const tenant = await m.Tenant.create({ slug: 'clinica-proveedor', name: 'Clínica Proveedor', status: 'active' })
  tenantId = String(tenant.id)
  const owner = await m.User.createUser({ tenantId, email: 'duena@proveedor.cr', password: 'ClaveSegura2026', fullName: 'Dueña', role: 'owner' }, { rounds: 4 })
  const agent = await m.Agent.findOne({ where: { code: 'facturas' } })
  await m.AgentLicense.create({ tenantId, agentId: agent!.id, activeFrom: new Date(Date.now() - 1000) })
  const session = await m.Session.start({ kind: 'user', subjectId: String(owner.id), tenantId, ip: '127.0.0.1', userAgent: 'test' })
  cookie = `${config.session.cookieName}=${signSessionToken({ subjectId: String(owner.id), sessionId: session.id, kind: 'user', tenantId, role: 'owner' }, session.expiresAt, config.jwt)}`

  // Proveedor simulado con la forma de error de Gemini (400 en el cuerpo de la respuesta).
  const fakeFetch = (async (_url: string, init: RequestInit) => {
    requestBodies.push(String(init.body))
    return new Response(JSON.stringify([{ error: { code: 400, message: 'Function call is missing a thought_signature.', status: 'INVALID_ARGUMENT' } }]), { status: 400 })
  }) as unknown as typeof fetch
  setLlmClientForTests(createLlmClient({ apiKey: 'llave-de-prueba-secreta', baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-prueba', fetch: fakeFetch }))
  server = createApp().listen(0)
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

after(async () => {
  setLlmClientForTests(null)
  server.close()
  await sequelize.close()
})

/** Captura lo que escriben stdout y stderr mientras corre `fn`. */
async function captureOutput(fn: () => Promise<void>): Promise<string> {
  const chunks: string[] = []
  const out = process.stdout.write.bind(process.stdout)
  const err = process.stderr.write.bind(process.stderr)
  const grab = (chunk: unknown) => {
    chunks.push(String(chunk))
    return true
  }
  process.stdout.write = grab as typeof process.stdout.write
  process.stderr.write = grab as typeof process.stderr.write
  try {
    await fn()
  } finally {
    process.stdout.write = out
    process.stderr.write = err
  }
  return chunks.join('')
}

test('un 400 del proveedor queda en la bitácora con su motivo, el host y el modelo, sin el prompt en logs ni en agent_runs', async () => {
  requestBodies = []
  let status = 0
  let body: { run: { result: string; error: string } } | null = null
  const logs = await captureOutput(async () => {
    const response = await fetch(`${baseUrl}/api/agents/invoices/run`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie, origin: config.corsOrigins[0] },
      body: JSON.stringify({ correo: SECRET_TEXT }),
    })
    status = response.status
    body = (await response.json()) as typeof body
  })

  assert.equal(status, 502)
  assert.equal(body!.run.result, 'error')
  assert.equal(body!.run.error, 'El proveedor de IA rechazó la petición (HTTP 400: 400 INVALID_ARGUMENT: Function call is missing a thought_signature.)')
  // El texto privado sí viajó al proveedor (es su trabajo)…
  assert.ok(requestBodies.some((b) => b.includes('Cliente Confidencial')))
  // …pero no aparece en los logs, ni la llave.
  assert.ok(logs.length > 0, 'el logger escribió algo')
  assert.doesNotMatch(logs, /Cliente Confidencial|1-1111-1111|llave-de-prueba-secreta/)
  assert.doesNotMatch(logs, /Eres "|<datos>/, 'sin el prompt de sistema ni los datos de la tarea')

  const run = await m.AgentRun.findOne({ where: { tenantId }, order: [['id', 'DESC']] })
  assert.equal(run!.provider, 'generativelanguage.googleapis.com')
  assert.equal(run!.model, 'gemini-prueba')
  assert.doesNotMatch(JSON.stringify(run!.toJSON()), /Cliente Confidencial|1-1111-1111|llave-de-prueba-secreta/)
})

test('AGENTS_LLM_REASONING_EFFORT es opcional y valida su valor; el tope de WhatsApp es 45 s por defecto', () => {
  const read = (vars: Record<string, string | undefined>) => {
    const env: NodeJS.ProcessEnv = { ...process.env }
    for (const [key, value] of Object.entries(vars)) {
      if (value === undefined) delete env[key]
      else env[key] = value
    }
    return execFileSync(process.execPath, ['--import', 'tsx', '--input-type=module', '-e',
      "const { config } = await import('./src/config/env.ts'); console.log(JSON.stringify([config.agents.reasoningEffort ?? null, config.agents.whatsappDeadlineMs]))"], { env, stdio: 'pipe' })
      .toString().trim()
  }
  assert.equal(read({ AGENTS_LLM_REASONING_EFFORT: undefined, AGENTS_WHATSAPP_DEADLINE_MS: undefined }), '[null,45000]')
  assert.equal(read({ AGENTS_LLM_REASONING_EFFORT: 'low', AGENTS_WHATSAPP_DEADLINE_MS: '30000' }), '["low",30000]')
  assert.throws(() => read({ AGENTS_LLM_REASONING_EFFORT: 'altisimo' }), /AGENTS_LLM_REASONING_EFFORT/)
  assert.throws(() => read({ AGENTS_WHATSAPP_DEADLINE_MS: '1000' }), /AGENTS_WHATSAPP_DEADLINE_MS/)
})
