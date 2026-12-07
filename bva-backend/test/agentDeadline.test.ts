import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { execFileSync } from 'node:child_process'
import { Sequelize } from 'sequelize'
import type { LlmClient, LlmResponse } from 'bva-agents'

// Límite corto para la prueba; en producción es 90 s (debajo del corte de 100 s de Cloudflare).
process.env.AGENTS_RUN_DEADLINE_MS = '1000'
process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS ??= '4'
process.env.AGENTS_LLM_API_KEY = ''

const { initModels } = await import('../src/models/index.js')
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')
const { signSessionToken } = await import('../src/utils/jwt.js')
const { setLlmClientForTests, syncAgentCatalog } = await import('../src/services/agentService.js')

const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(sequelize)

/** IA que nunca contesta: solo termina cuando el agente la cancela por tiempo. */
const hangingLlm: LlmClient = {
  chat: ({ signal }) =>
    new Promise<LlmResponse>((_resolve, reject) => {
      signal?.addEventListener('abort', () => reject(Object.assign(new Error('cancelada'), { name: 'AbortError' })), { once: true })
    }),
}

let server: Server
let baseUrl = ''
let cookie = ''
let tenantId = ''

before(async () => {
  await sequelize.sync({ force: true })
  await syncAgentCatalog()
  const tenant = await m.Tenant.create({ slug: 'clinica-reloj', name: 'Clínica Reloj', status: 'active' })
  tenantId = String(tenant.id)
  const owner = await m.User.createUser({ tenantId, email: 'duena@reloj.cr', password: 'ClaveSegura2026', fullName: 'Dueña', role: 'owner' }, { rounds: 4 })
  const agent = await m.Agent.findOne({ where: { code: 'facturas' } })
  await m.AgentLicense.create({ tenantId, agentId: agent!.id, activeFrom: new Date(Date.now() - 1000) })
  // Cupo con ejecuciones incluidas: así se ve si la ejecución vencida se cobra o se devuelve.
  await m.AgentQuota.create({
    tenantId, agentCode: 'facturas', includedRuns: 10, usedRuns: 0, extraRuns: 0,
    periodStart: new Date(Date.now() - 1000), periodEnd: new Date(Date.now() + 86_400_000),
  })
  const session = await m.Session.start({ kind: 'user', subjectId: String(owner.id), tenantId, ip: '127.0.0.1', userAgent: 'test' })
  cookie = `${config.session.cookieName}=${signSessionToken({ subjectId: String(owner.id), sessionId: session.id, kind: 'user', tenantId, role: 'owner' }, session.expiresAt, config.jwt)}`
  setLlmClientForTests(hangingLlm)
  server = createApp().listen(0)
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

after(async () => {
  setLlmClientForTests(null)
  server.close()
  await sequelize.close()
})

test('una ejecución que pasa AGENTS_RUN_DEADLINE_MS responde a tiempo con error y no gasta el cupo', async () => {
  assert.equal(config.agents.runDeadlineMs, 1000)
  const started = Date.now()
  const response = await fetch(`${baseUrl}/api/agents/invoices/run`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie, origin: config.corsOrigins[0] },
    body: JSON.stringify({ correo: 'Factura 00100001010000000123 de Distribuidora Sol, total 11300' }),
  })
  const elapsed = Date.now() - started
  const body = (await response.json()) as { run: { result: string; error: string } }

  assert.equal(response.status, 502)
  assert.equal(body.run.result, 'error')
  assert.match(body.run.error, /tiempo/)
  // Responde poco después del límite (muy por debajo de los 100 s de Cloudflare).
  assert.ok(elapsed < 5000, `tardó ${elapsed} ms`)
  const quota = await m.AgentQuota.findOne({ where: { tenantId, agentCode: 'facturas' } })
  assert.equal(quota!.usedRuns, 0)
  assert.equal(await m.AgentRun.count({ where: { tenantId, result: 'error' } }), 1)
})

test('AGENTS_RUN_DEADLINE_MS es 90 s por defecto y rechaza valores fuera de rango', () => {
  const read = (value?: string) => {
    const env: NodeJS.ProcessEnv = { ...process.env }
    if (value === undefined) delete env.AGENTS_RUN_DEADLINE_MS
    else env.AGENTS_RUN_DEADLINE_MS = value
    return execFileSync(process.execPath, ['--import', 'tsx', '--input-type=module', '-e',
      "const { config } = await import('./src/config/env.ts'); console.log(config.agents.runDeadlineMs)"], { env, stdio: 'pipe' })
      .toString().trim()
  }
  assert.equal(read(), '90000')
  assert.throws(() => read('200000'), /AGENTS_RUN_DEADLINE_MS/)
  assert.throws(() => read('500'), /AGENTS_RUN_DEADLINE_MS/)
})
