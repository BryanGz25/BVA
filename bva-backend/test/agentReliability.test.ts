import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { Sequelize } from 'sequelize'

process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS ??= '4'
process.env.AGENTS_LLM_API_KEY = ''

const { initModels } = await import('../src/models/index.js')
const { reviewKindOf } = await import('../src/models/agents.js')
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')
const { signSessionToken } = await import('../src/utils/jwt.js')
const { syncAgentCatalog } = await import('../src/services/agentService.js')
const { reliabilityByAgent } = await import('../src/services/agentReliability.js')

const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(sequelize)

let server: Server
let baseUrl = ''
let tenantA = ''
let tenantB = ''
const cookies: Record<string, string> = {}

async function login(tenantId: string, email: string, role: 'owner' | 'agent') {
  const user = await m.User.createUser({ tenantId, email, password: 'ClaveSegura2026', fullName: 'Persona', role }, { rounds: 4 })
  const session = await m.Session.start({ kind: 'user', subjectId: String(user.id), tenantId, ip: '127.0.0.1', userAgent: 'test' })
  return `${config.session.cookieName}=${signSessionToken({ subjectId: String(user.id), sessionId: session.id, kind: 'user', tenantId, role }, session.expiresAt, config.jwt)}`
}

before(async () => {
  await sequelize.sync({ force: true })
  await syncAgentCatalog()
  tenantA = String((await m.Tenant.create({ slug: 'clinica-a', name: 'Clínica A', status: 'active' })).id)
  tenantB = String((await m.Tenant.create({ slug: 'tienda-b', name: 'Tienda B', status: 'active' })).id)
  const redes = await m.Agent.findOne({ where: { code: 'redes' } })
  const rag = await m.Agent.findOne({ where: { code: 'rag' } })
  const run = (tenantId: string, agentId: unknown, result: 'ok' | 'revisar' | 'error', extra: Record<string, unknown> = {}) =>
    m.AgentRun.create({ tenantId, agentId: agentId as string, trigger: 'user', inputSummary: 'x', result, steps: 1, promptTokens: 0, completionTokens: 0, durationMs: 0, ...extra })

  // Empresa A: 2 ok, 1 aprobación nueva, 1 verificación nueva, 1 error y 2 filas viejas sin review_kind.
  await run(tenantA, redes!.id, 'ok')
  await run(tenantA, rag!.id, 'ok')
  await run(tenantA, redes!.id, 'revisar', { reviewKind: 'approval', reviewReason: 'Borradores: requieren aprobación' })
  await run(tenantA, rag!.id, 'revisar', { reviewKind: 'verification', reviewReason: 'Verificación pendiente: fuentes' })
  await run(tenantA, rag!.id, 'error', { error: 'El proveedor de IA está saturado' })
  await run(tenantA, rag!.id, 'revisar', { reviewReason: 'Verificación pendiente: falta algo' })
  await run(tenantA, redes!.id, 'revisar', { reviewReason: 'Borradores de redes sociales: requieren aprobación humana' })
  // Empresa B: no debe aparecer en los números de A.
  await run(tenantB, redes!.id, 'error', { error: 'otro' })
  await run(tenantB, redes!.id, 'revisar', { reviewKind: 'verification', reviewReason: 'Verificación pendiente: x' })

  cookies.owner = await login(tenantA, 'duena@a.cr', 'owner')
  cookies.agent = await login(tenantA, 'colaborador@a.cr', 'agent')
  server = createApp().listen(0)
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

after(async () => {
  server.close()
  await sequelize.close()
})

test('las filas viejas sin review_kind se deducen por el motivo; ok y error no llevan tipo', () => {
  assert.equal(reviewKindOf({ result: 'revisar', reviewKind: null, reviewReason: 'Verificación pendiente: algo' }), 'verification')
  assert.equal(reviewKindOf({ result: 'revisar', reviewKind: null, reviewReason: 'Hay recordatorios en tono firme' }), 'approval')
  assert.equal(reviewKindOf({ result: 'revisar', reviewKind: 'approval', reviewReason: 'Verificación pendiente' }), 'approval')
  assert.equal(reviewKindOf({ result: 'ok', reviewKind: null, reviewReason: null }), null)
})

test('el conteo separa ok, aprobación, verificación fallida y error, por agente y sin mezclar empresas', async () => {
  const { total, byAgent } = await reliabilityByAgent({ tenantId: tenantA })
  assert.deepEqual(total, { total: 7, ok: 2, approval: 2, verification: 2, error: 1 })
  assert.deepEqual(byAgent.find((a) => a.code === 'rag'), { code: 'rag', name: (await m.Agent.findOne({ where: { code: 'rag' } }))!.name, total: 4, ok: 1, approval: 0, verification: 2, error: 1 })
  assert.deepEqual(byAgent.find((a) => a.code === 'redes'), { code: 'redes', name: (await m.Agent.findOne({ where: { code: 'redes' } }))!.name, total: 3, ok: 1, approval: 2, verification: 0, error: 0 })

  const all = await reliabilityByAgent({})
  assert.deepEqual(all.total, { total: 9, ok: 2, approval: 2, verification: 3, error: 2 })
})

test('GET /api/agent-runs/reliability: solo la empresa de la sesión y solo dueño, admin o auditor', async () => {
  const get = (cookie: string, query = '') => fetch(`${baseUrl}/api/agent-runs/reliability${query}`, { headers: { cookie, origin: config.corsOrigins[0] } })
  const response = await get(cookies.owner!)
  assert.equal(response.status, 200)
  const body = (await response.json()) as { days: number; total: Record<string, number> }
  assert.equal(body.days, 30)
  assert.deepEqual(body.total, { total: 7, ok: 2, approval: 2, verification: 2, error: 1 })

  assert.equal((await get(cookies.owner!, '?days=abc')).status, 400)
  assert.equal((await get(cookies.agent!)).status, 403)

  // La bitácora también entrega el tipo, deducido en las filas viejas.
  const runs = (await (await fetch(`${baseUrl}/api/agent-runs?result=revisar`, { headers: { cookie: cookies.owner!, origin: config.corsOrigins[0] } })).json()) as {
    runs: Array<{ reviewReason: string; reviewKind: string }>
  }
  const legacy = runs.runs.find((r) => r.reviewReason === 'Verificación pendiente: falta algo')
  assert.equal(legacy?.reviewKind, 'verification')
})
