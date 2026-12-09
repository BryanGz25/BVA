import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHmac } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import type { Request, Response } from 'express'
import { Sequelize, Transaction } from 'sequelize'

process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS = '4'
process.env.CORS_ORIGIN = 'http://localhost:5173'
process.env.AGENTS_LLM_API_KEY = ''
process.env.N8N_WEBHOOK_URL = 'https://n8n.ejemplo.cr/webhook/bva'
process.env.N8N_WEBHOOK_SECRET = 'secreto-de-n8n-para-las-pruebas-123'

const { initModels } = await import('../src/models/index.js')
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')
const { signSessionToken } = await import('../src/utils/jwt.js')
const { syncAgentCatalog } = await import('../src/services/agentService.js')
const { revokeUserAccess } = await import('../src/services/userAccess.js')
const { ensurePlatformTenant, isPlatformTenant, isReservedSlug } = await import('../src/services/platformTenant.js')
const { notifyAutomation, signAutomationPayload } = await import('../src/utils/automation.js')
const { requireRole, requireSuperAdmin, requireModule } = await import('../src/middlewares/requireRole.js')
const { toHttpError } = await import('../src/utils/dbErrors.js')
const { createShutdown } = await import('../src/utils/shutdown.js')

// Archivo temporal (no `:memory:`) para que cada transacción tenga su propia conexión, como en
// MySQL: así las pruebas de concurrencia son reales.
const folder = mkdtempSync(join(tmpdir(), 'bva-hardening-'))
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: join(folder, 'pruebas.sqlite'),
  logging: false,
  transactionType: Transaction.TYPES.IMMEDIATE,
  // Solo se reintenta cuando SQLite está ocupado (no ante errores de validación o unicidad).
  retry: { max: 30, match: [/SQLITE_BUSY/] },
})
const m = initModels(sequelize)

const ORIGIN = 'http://localhost:5173'
let server: Server
let baseUrl = ''
let adminSession = ''
let counter = 0

before(async () => {
  await sequelize.sync({ force: true })
  await syncAgentCatalog()
  const admin = await m.SuperAdmin.createAdmin({ email: 'root@bva.cr', fullName: 'Root', password: 'ClaveMuyLarga2026!' }, { rounds: 4 })
  adminSession = await cookieFor('super_admin', admin.id, null, 'super_admin')
  server = createApp({ rateLimits: { global: 10_000, admin: 10_000, publicForm: 1000 } }).listen(0)
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

after(async () => {
  server.close()
  await sequelize.close()
  rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
})

async function cookieFor(kind: 'user' | 'super_admin', id: number | string, tenantId: number | string | null, role: string) {
  const session = await m.Session.start({ kind, subjectId: id, tenantId, ip: '127.0.0.1', userAgent: 'test' })
  const claims = { subjectId: String(id), sessionId: session.id, kind, tenantId: tenantId === null ? null : String(tenantId), role }
  return `${config.session.cookieName}=${signSessionToken(claims, session.expiresAt, config.jwt)}`
}

async function api(method: string, path: string, { auth, body }: { auth?: string; body?: unknown } = {}) {
  const headers: Record<string, string> = { 'content-type': 'application/json', origin: ORIGIN }
  if (auth?.startsWith('bva_agt_')) headers.authorization = `Bearer ${auth}`
  else if (auth) headers.cookie = auth
  const response = await fetch(`${baseUrl}/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  const text = await response.text()
  return { status: response.status, headers: response.headers, body: text ? JSON.parse(text) : null }
}

/** Empresa nueva con su dueño y una sesión abierta. */
async function company() {
  counter += 1
  const tenant = await m.Tenant.create({ slug: `empresa-${counter}`, name: `Empresa ${counter}`, status: 'active' })
  const owner = await m.User.createUser(
    { tenantId: tenant.id, email: `dueno${counter}@x.cr`, fullName: 'Dueña', password: 'ClaveSegura2026', role: 'owner' },
    { rounds: 4 },
  )
  return { tenant, owner, session: await cookieFor('user', owner.id, tenant.id, 'owner') }
}

const newToken = (auth: string) => api('POST', '/agent-tokens', { auth, body: { name: 'n8n', agents: ['facturas'] } })
const auditCount = (action: string, tenantId: number | string) => m.AuditLog.count({ where: { action, tenantId } })

/* ───────── Tokens de agente y accesos ───────── */

test('un token cuyo creador ya no está activo se rechaza', async () => {
  const { owner, session } = await company()
  const token = (await newToken(session)).body.token as string
  assert.equal((await api('GET', '/agents', { auth: token })).status, 200)
  await m.User.update({ status: 'disabled' }, { where: { id: owner.id } })
  assert.equal((await api('GET', '/agents', { auth: token })).status, 401)
})

test('revokeUserAccess cierra sesiones y revoca solo los tokens del usuario, y respeta la transacción', async () => {
  const a = await company()
  const b = await company()
  await newToken(a.session)
  await newToken(b.session)
  const live = { where: { createdBy: a.owner.id, revokedAt: null } }

  await assert.rejects(
    sequelize.transaction(async (transaction) => {
      await revokeUserAccess(a.owner.id, { transaction })
      throw new Error('deshacer')
    }),
    /deshacer/,
  )
  assert.equal(await m.AgentToken.count(live), 1)
  assert.equal((await api('GET', '/auth/me', { auth: a.session })).status, 200)

  assert.deepEqual(await revokeUserAccess(a.owner.id), { sessions: 1, agentTokens: 1 })
  assert.equal(await m.AgentToken.count(live), 0)
  assert.equal((await api('GET', '/auth/me', { auth: a.session })).status, 401)
  assert.equal((await api('GET', '/auth/me', { auth: b.session })).status, 200)
  assert.equal(await m.AgentToken.count({ where: { createdBy: b.owner.id, revokedAt: null } }), 1)
})

test('completar una baja de cuenta revoca los tokens de agente del usuario', async () => {
  const { tenant, session } = await company()
  const admin = await m.User.createUser(
    { tenantId: tenant.id, email: 'segundo@x.cr', fullName: 'Segundo', password: 'ClaveSegura2026', role: 'admin' },
    { rounds: 4 },
  )
  const adminUserSession = await cookieFor('user', admin.id, tenant.id, 'admin')
  const token = (await newToken(adminUserSession)).body.token as string
  const made = await api('POST', '/account/deletion-requests', { auth: adminUserSession, body: { password: 'ClaveSegura2026' } })
  assert.equal(made.status, 201)
  const done = await api('PATCH', `/admin/deletion-requests/${made.body.request.id}`, { auth: adminSession, body: { status: 'completed' } })
  assert.equal(done.status, 200)
  assert.equal(await m.AgentToken.count({ where: { createdBy: admin.id, revokedAt: null } }), 0)
  assert.equal((await api('GET', '/agents', { auth: token })).status, 401)
  assert.equal((await api('GET', '/auth/me', { auth: session })).status, 200)
})

test('crear y revocar un token queda en la bitácora, sin el secreto', async () => {
  const { tenant, session } = await company()
  const created = await newToken(session)
  const id = created.body.agentToken.id
  await api('DELETE', `/agent-tokens/${id}`, { auth: session })
  await api('DELETE', `/agent-tokens/${id}`, { auth: session })
  assert.equal(await auditCount('agent_token.create', tenant.id), 1)
  assert.equal(await auditCount('agent_token.revoke', tenant.id), 1)
  const log = await m.AuditLog.findOne({ where: { action: 'agent_token.create', tenantId: tenant.id } })
  assert.ok(!JSON.stringify(log?.metadata).includes(created.body.token))
})

/* ───────── Concurrencia ───────── */

test('dos aprobaciones simultáneas: gana una, la otra recibe 409 y se registra una sola vez', async () => {
  const { tenant, owner, session } = await company()
  const agent = await m.Agent.findOne({ where: { code: 'redes' } })
  const run = await m.AgentRun.create({
    tenantId: tenant.id, agentId: agent!.id, userId: owner.id, trigger: 'user', inputSummary: 'x', result: 'revisar',
    steps: 1, promptTokens: 0, completionTokens: 0, durationMs: 0,
  })
  const replies = await Promise.all(Array.from({ length: 4 }, () => api('POST', `/agent-runs/${run.id}/approve`, { auth: session })))
  assert.deepEqual(replies.map((r) => r.status).sort(), [200, 409, 409, 409])
  assert.equal(await auditCount('agent_run.approve', tenant.id), 1)
})

test('el tope de 20 tokens activos no se salta con altas simultáneas', async () => {
  const { tenant, owner, session } = await company()
  for (let i = 0; i < 18; i += 1) {
    await m.AgentToken.create({
      tenantId: tenant.id, createdBy: owner.id, name: `t${i}`, prefix: (0xa000 + i).toString(16).padStart(8, '0'),
      tokenHash: 'a'.repeat(64), scopes: ['facturas'], expiresAt: new Date(Date.now() + 86_400_000),
    })
  }
  const replies = await Promise.all(Array.from({ length: 6 }, () => newToken(session)))
  assert.equal(replies.filter((r) => r.status === 201).length, 2)
  assert.equal(replies.filter((r) => r.status === 409).length, 4)
  assert.equal(await m.AgentToken.count({ where: { tenantId: tenant.id, revokedAt: null } }), 20)
})

test('una sola solicitud de baja pendiente por usuario, aun con envíos simultáneos', async () => {
  const { tenant } = await company()
  const user = await m.User.createUser(
    { tenantId: tenant.id, email: 'baja@x.cr', fullName: 'Baja', password: 'ClaveSegura2026', role: 'agent' },
    { rounds: 4 },
  )
  const session = await cookieFor('user', user.id, tenant.id, 'agent')
  const send = () => api('POST', '/account/deletion-requests', { auth: session, body: { password: 'ClaveSegura2026' } })
  const replies = await Promise.all([send(), send(), send()])
  assert.deepEqual(replies.map((r) => r.status).sort(), [201, 409, 409])
  // Rechazada la anterior, puede pedirla de nuevo.
  const first = replies.find((r) => r.status === 201)!
  await api('PATCH', `/admin/deletion-requests/${first.body.request.id}`, { auth: adminSession, body: { status: 'rejected' } })
  assert.equal((await send()).status, 201)
})

test('blockIp es idempotente y la caché de IP bloqueadas se invalida al bloquear y liberar', async () => {
  const ip = '10.200.0.1'
  assert.equal(await m.SecurityBlock.isIpBlockedCached(ip), false)
  const results = await Promise.all(Array.from({ length: 5 }, () => m.SecurityBlock.blockIp(ip, 'prueba')))
  assert.equal(results.filter(Boolean).length, 1)
  assert.equal(await m.SecurityBlock.count({ where: { ip, releasedAt: null } }), 1)
  assert.equal(await m.SecurityBlock.isIpBlockedCached(ip), true)

  const block = await m.SecurityBlock.findOne({ where: { ip, releasedAt: null } })
  assert.equal((await api('DELETE', `/admin/security/blocks/${block!.id}`, { auth: adminSession })).status, 200)
  assert.equal((await api('DELETE', `/admin/security/blocks/${block!.id}`, { auth: adminSession })).status, 404)
  assert.equal(await m.SecurityBlock.isIpBlockedCached(ip), false)
  assert.equal(await m.SecurityBlock.blockIp(ip, 'otra vez'), true)
})

test('bloqueo manual repetido responde 409 sin duplicar la bitácora', async () => {
  const body = { kind: 'ip', ip: '10.200.0.2', reason: 'prueba' }
  assert.equal((await api('POST', '/admin/security/blocks', { auth: adminSession, body })).status, 201)
  assert.equal((await api('POST', '/admin/security/blocks', { auth: adminSession, body })).status, 409)
  assert.equal(await m.AuditLog.count({ where: { action: 'security.block.ip.manual', entityId: body.ip } }), 1)
})

/* ───────── Transacciones ───────── */

test('si no se puede registrar en la bitácora, no se guarda la solicitud ni se cambia la empresa', async (t) => {
  const { tenant, session } = await company()
  t.mock.method(m.AuditLog, 'record', async () => {
    throw new Error('bitácora caída')
  })
  const before = await m.ClientRequest.count()
  const request = { name: 'Ana', email: 'ana@x.cr', message: 'Hola', consent: true }
  assert.equal((await api('POST', '/requests', { body: request })).status, 500)
  assert.equal(await m.ClientRequest.count(), before)

  const patch = await api('PATCH', `/admin/tenants/${tenant.id}`, { auth: adminSession, body: { status: 'suspended' } })
  assert.equal(patch.status, 500)
  assert.equal((await m.Tenant.findByPk(tenant.id))?.status, 'active')
  assert.equal((await api('GET', '/auth/me', { auth: session })).status, 200)
})

/* ───────── Empresa de plataforma ───────── */

test('los identificadores reservados no se pueden usar al crear ni al editar una empresa', async () => {
  for (const slug of ['bva', 'admin', 'api', 'www']) {
    assert.ok(isReservedSlug(slug))
    const created = await api('POST', '/admin/tenants', { auth: adminSession, body: { slug, name: 'Falsa' } })
    assert.equal(created.status, 400, slug)
  }
  const { tenant } = await company()
  assert.equal((await api('PATCH', `/admin/tenants/${tenant.id}`, { auth: adminSession, body: { slug: 'bva' } })).status, 400)
  assert.equal((await api('PATCH', `/admin/tenants/${tenant.id}`, { auth: adminSession, body: { slug: 'empresa-1' } })).status, 409)
  const renamed = await api('PATCH', `/admin/tenants/${tenant.id}`, { auth: adminSession, body: { slug: 'nombre-nuevo' } })
  assert.equal(renamed.body.tenant.slug, 'nombre-nuevo')
})

test('ser la empresa de plataforma depende de isPlatform, no del identificador', async () => {
  assert.equal(await ensurePlatformTenant(), null)
  const bva = await m.Tenant.create({ slug: 'bva', name: 'BVA', status: 'active' })
  assert.equal(isPlatformTenant(bva), false)
  assert.equal(await ensurePlatformTenant(), String(bva.id))
  assert.equal(isPlatformTenant(await m.Tenant.findByPk(bva.id)), true)
  // Ya marcada, no se mueve aunque cambie el identificador; y la API no permite marcar otra.
  await bva.update({ slug: 'bva-nuevo' })
  assert.equal(await ensurePlatformTenant(), String(bva.id))
  const { tenant } = await company()
  await api('PATCH', `/admin/tenants/${tenant.id}`, { auth: adminSession, body: { name: 'Otra', isPlatform: true } })
  assert.equal((await m.Tenant.findByPk(tenant.id))?.isPlatform, false)
})

/* ───────── Sesiones ───────── */

test('listSessions filtra las inactivas antes de paginar y la purga borra solo las terminadas viejas', async () => {
  const { tenant, owner } = await company()
  const start = () => m.Session.start({ kind: 'user', subjectId: owner.id, tenantId: tenant.id, ip: '127.0.0.1', userAgent: null })
  const idle = await start()
  await idle.update({ lastActivityAt: new Date(Date.now() - config.session.idleMs - 60_000) })
  const old = await start()
  await old.update({ revokedAt: new Date(Date.now() - 30 * 86_400_000) })

  const list = await api('GET', '/admin/security/sessions?limit=100', { auth: adminSession })
  assert.equal(list.body.total, list.body.items.length)
  assert.ok(!list.body.items.some((s: { id: string }) => s.id === idle.id || s.id === old.id))

  assert.equal(await m.Session.pruneEndedBefore(7), 1)
  assert.equal(await m.Session.findByPk(old.id), null)
  assert.ok(await m.Session.findByPk(idle.id))
})

/* ───────── Disponibilidad, id de petición y apagado ───────── */

test('/health/ready responde 200 con la base disponible y 503 si falla, sin detalles', async (t) => {
  const ok = await api('GET', '/health/ready')
  assert.deepEqual([ok.status, ok.body], [200, { status: 'ok', database: 'ok' }])
  t.mock.method(sequelize, 'authenticate', async () => {
    throw new Error('ECONNREFUSED 10.0.0.1')
  })
  t.mock.method(process.stderr, 'write', () => true)
  const down = await api('GET', '/health/ready')
  assert.deepEqual([down.status, down.body], [503, { status: 'unavailable', database: 'error' }])
})

test('cada respuesta lleva X-Request-Id y se reutiliza el que llega si es válido', async () => {
  assert.match(String((await api('GET', '/health')).headers.get('x-request-id')), /^[0-9a-f-]{36}$/)
  const own = await fetch(`${baseUrl}/api/health`, { headers: { 'x-request-id': 'proxy-12345678' } })
  assert.equal(own.headers.get('x-request-id'), 'proxy-12345678')
  const bad = await fetch(`${baseUrl}/api/health`, { headers: { 'x-request-id': '<script>' } })
  assert.notEqual(bad.headers.get('x-request-id'), '<script>')
})

test('el apagado cierra limpio y, si se cuelga, fuerza la salida', async () => {
  const codes: number[] = []
  const clean = createShutdown({ server: { close: (done) => done() }, cleanup: async () => {}, exit: (c) => codes.push(c) })
  clean()
  clean()
  await new Promise((resolve) => setTimeout(resolve, 10))
  assert.deepEqual(codes, [0])
  const stuck = createShutdown({ server: { close: () => {} }, cleanup: async () => {}, timeoutMs: 10, exit: (c) => codes.push(c) })
  stuck()
  await new Promise((resolve) => setTimeout(resolve, 60))
  assert.deepEqual(codes, [0, 1])
})

/* ───────── n8n y configuración ───────── */

test('el aviso a n8n lleva id único, timestamp y firma sha256 de `timestamp.cuerpo`', async (t) => {
  const sent: { headers: Record<string, string>; body: string }[] = []
  t.mock.method(globalThis, 'fetch', async (_url: string, init: { headers: Record<string, string>; body: string }) => {
    sent.push(init)
    return { ok: true, status: 200 }
  })
  assert.equal(await notifyAutomation('request.created', { name: 'Ana' }), true)
  await notifyAutomation('request.created', { name: 'Ana' })

  const [first, second] = sent
  const timestamp = first!.headers['X-BVA-Timestamp']!
  assert.match(timestamp, /^\d{10}$/)
  assert.ok(Math.abs(Number(timestamp) - Date.now() / 1000) < 5)
  const expected = createHmac('sha256', process.env.N8N_WEBHOOK_SECRET!).update(`${timestamp}.${first!.body}`).digest('hex')
  assert.equal(first!.headers['X-BVA-Signature'], `sha256=${expected}`)
  assert.notEqual(signAutomationPayload('otro', timestamp, first!.body), `sha256=${expected}`)
  const body = JSON.parse(first!.body)
  assert.deepEqual(Object.keys(body), ['id', 'event', 'at', 'data'])
  assert.match(body.id, /^[0-9a-f-]{36}$/)
  assert.notEqual(body.id, JSON.parse(second!.body).id)
})

test('en producción se exigen N8N_WEBHOOK_SECRET (si hay webhook) y TRACKING_SECRET', () => {
  const load = (extra: Record<string, string>) =>
    execFileSync(process.execPath, ['--import', 'tsx', '--input-type=module', '-e', "await import('./src/config/env.ts')"], {
      env: {
        ...process.env,
        NODE_ENV: 'production',
        // Fijo aquí: el .env de cada computadora puede traer la pasarela simulada (prohibida en producción).
        PAYMENTS_PROVIDER: 'onvo',
        ONVO_SECRET_KEY: '',
        ONVO_PUBLISHABLE_KEY: '',
        ONVO_WEBHOOK_SECRET: '',
        CORS_ORIGIN: 'https://bva.cr',
        N8N_WEBHOOK_SECRET: 'secreto-de-n8n-para-las-pruebas-123',
        TRACKING_SECRET: 'llave-de-seguimiento-de-mas-de-32-caracteres',
        MFA_ENCRYPTION_KEY: 'llave-del-segundo-factor-de-mas-de-32-caracteres',
        ...extra,
      },
      stdio: 'pipe',
    })
  assert.doesNotThrow(() => load({}))
  assert.throws(() => load({ N8N_WEBHOOK_SECRET: '' }), /exige N8N_WEBHOOK_SECRET/)
  assert.doesNotThrow(() => load({ N8N_WEBHOOK_SECRET: '', N8N_WEBHOOK_URL: '' }))
  assert.throws(() => load({ TRACKING_SECRET: '' }), /TRACKING_SECRET/)
  assert.throws(() => load({ TRACKING_SECRET: 'corta' }), /al menos 32/)
  // n8n dentro del mismo servidor (docker-compose) puede ir por http; hacia afuera, solo https.
  assert.doesNotThrow(() => load({ N8N_WEBHOOK_URL: 'http://n8n:5678/webhook/bva-eventos' }))
  assert.throws(() => load({ N8N_WEBHOOK_URL: 'http://n8n.ejemplo.cr/webhook/bva' }), /debe usar https/)
})

/* ───────── Errores del ORM ───────── */

test('los errores de Sequelize se traducen a mensajes en español sin detalles internos', async () => {
  const error = await m.Tenant.create({ slug: 'Slug Malo', name: 'X' }).catch((e: unknown) => e)
  assert.throws(() => toHttpError(error, { slug: 'El identificador' }), { status: 400, message: 'El identificador no tiene un formato válido' })
  const duplicated = await m.Tenant.create({ slug: 'empresa-1', name: 'X' }).catch((e: unknown) => e)
  assert.throws(() => toHttpError(duplicated), { status: 409, message: 'Ya existe un registro con esos datos' })
  const other = new Error('otra cosa')
  assert.throws(() => toHttpError(other), (e) => e === other)
})

test('los validadores propios de un modelo conservan su mensaje en español', async () => {
  const campaign = m.Campaign.build({
    kind: 'promotion', title: 'X', startsAt: new Date(), endsAt: new Date(Date.now() - 86_400_000), createdBy: 1,
  })
  const error = await campaign.validate().catch((e: unknown) => e)
  assert.throws(() => toHttpError(error), { status: 400, message: 'La fecha de fin debe ser posterior a la de inicio' })
})

/* ───────── Middlewares de permisos ───────── */

type Guard = ReturnType<typeof requireRole>

/** Ejecuta un middleware con un `req.user` dado y devuelve el estado del error (o 200 si pasa). */
function run(guard: Guard, user?: Record<string, unknown>): Promise<number> {
  return new Promise((resolve) => {
    void guard({ user } as unknown as Request, {} as Response, (error?: unknown) => resolve((error as { status?: number } | undefined)?.status ?? 200))
  })
}

test('requireRole solo deja pasar a usuarios de empresa con uno de los roles', async () => {
  const guard = requireRole('owner', 'admin')
  assert.equal(await run(guard, { kind: 'user', role: 'owner' }), 200)
  assert.equal(await run(guard, { kind: 'user', role: 'viewer' }), 403)
  assert.equal(await run(guard, { kind: 'super_admin', role: 'owner' }), 403)
  assert.equal(await run(guard), 403)
})

test('requireSuperAdmin solo deja pasar al super administrador', async () => {
  assert.equal(await run(requireSuperAdmin, { kind: 'super_admin', role: 'super_admin' }), 200)
  assert.equal(await run(requireSuperAdmin, { kind: 'user', role: 'owner' }), 403)
  assert.equal(await run(requireSuperAdmin), 403)
})

test('requireModule exige el módulo habilitado en la empresa de la sesión', async () => {
  const a = await company()
  const b = await company()
  await m.TenantModule.create({ tenantId: a.tenant.id, moduleKey: 'crm', enabled: true })
  await m.TenantModule.create({ tenantId: b.tenant.id, moduleKey: 'crm', enabled: false })
  const guard = requireModule('crm')
  assert.equal(await run(guard, { kind: 'user', tenantId: String(a.tenant.id) }), 200)
  assert.equal(await run(guard, { kind: 'user', tenantId: String(b.tenant.id) }), 403)
  assert.equal(await run(guard, { kind: 'super_admin', tenantId: null }), 403)
  assert.equal(await run(guard), 403)
})

test('sesión: si MySQL no cuenta filas cambiadas (dos peticiones en el mismo segundo) la sesión sigue viva', async (t) => {
  const session = await m.Session.start({ kind: 'user', subjectId: 999_999, tenantId: 1, ip: '127.0.0.1', userAgent: 'test' })
  // Sequelize usa `-FOUND_ROWS` en MySQL: un UPDATE que deja los mismos valores devuelve 0.
  t.mock.method(m.Session, 'update', async () => [0])
  const touched = await m.Session.touch(session.id)
  assert.equal(touched?.id, session.id)
  assert.equal(touched?.revokedAt ?? null, null)
})
