import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { Sequelize } from 'sequelize'
process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.CORS_ORIGIN = 'http://localhost:5173'
process.env.MAIL_LOG = 'off'
delete process.env.SMTP_HOST
const { initModels } = await import('../src/models/index.js')
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')
const { signSessionToken } = await import('../src/utils/jwt.js')
const { totpCode, currentStep, verifyTotp, base32Decode, base32Encode, sealSecret, openSecret } = await import('../src/utils/totp.js')
const { adminCan } = await import('../src/middlewares/adminPolicy.js')

/** Equipo de BVA: roles con permisos en el servidor, alta y baja de administradores y segundo factor. */
const db = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(db)
let server: Server
let url: string
const PASSWORD = 'ClaveSegura2026'
const cookies: Record<string, string> = {}
const ids: Record<string, string> = {}

async function cookie(id: string) {
  const session = await m.Session.start({ kind: 'super_admin', subjectId: id, tenantId: null, ip: '127.0.0.1', userAgent: 'test' })
  return `${config.session.cookieName}=${signSessionToken({ subjectId: id, sessionId: session.id, kind: 'super_admin', tenantId: null, role: 'super_admin' }, session.expiresAt, config.jwt)}`
}
async function api(method: string, path: string, auth = '', body?: unknown) {
  const response = await fetch(`${url}/api${path}`, {
    method,
    headers: { cookie: auth, origin: config.corsOrigins[0]!, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await response.text()
  return { status: response.status, body: (text ? JSON.parse(text) : null) as any, setCookie: response.headers.get('set-cookie') }
}

before(async () => {
  await db.sync({ force: true })
  for (const [key, adminRole] of [['owner', 'owner'], ['support', 'support'], ['finance', 'finance'], ['readonly', 'readonly']] as const) {
    const admin = await m.SuperAdmin.createAdmin({ email: `${key}@bva.cr`, fullName: `Admin ${key}`, password: PASSWORD, adminRole }, { rounds: 4 })
    ids[key] = String(admin.id)
    cookies[key] = await cookie(String(admin.id))
  }
  await m.Tenant.create({ slug: 'hotel', name: 'Hotel', status: 'active' })
  server = createApp({ rateLimits: { login: 100 } }).listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})
after(async () => {
  await new Promise((resolve) => server.close(resolve))
  await db.close()
})

test('TOTP: coincide con el vector de la RFC 6238 y no acepta el mismo código dos veces', () => {
  // RFC 6238, SHA-1, secreto "12345678901234567890", t = 59 s → 94287082 (los últimos 6: 287082).
  const secret = base32Encode(Buffer.from('12345678901234567890'))
  assert.equal(totpCode(secret, 1), '287082')
  assert.equal(base32Decode(secret).toString(), '12345678901234567890')
  const now = Date.now()
  const code = totpCode(secret, currentStep(now))
  const step = verifyTotp(secret, code, null, now)
  assert.equal(step, currentStep(now))
  assert.equal(verifyTotp(secret, code, step, now), null)
  assert.equal(verifyTotp(secret, '12345', null, now), null)
  const sealed = sealSecret(secret, 'llave-del-servidor-con-32-caracteres!!')
  assert.notEqual(sealed, secret)
  assert.equal(openSecret(sealed, 'llave-del-servidor-con-32-caracteres!!'), secret)
  assert.throws(() => openSecret(sealed, 'otra-llave-del-servidor-con-32-caracteres'))
})

test('política: cada rol solo cambia lo suyo y el equipo es solo del dueño', async () => {
  assert.equal(adminCan('admin', 'readonly', 'GET', '/tenants'), true)
  assert.equal(adminCan('admin', 'readonly', 'PATCH', '/tenants/1'), false)
  assert.equal(adminCan('admin', 'finance', 'POST', '/subscriptions/1/payments'), true)
  assert.equal(adminCan('admin', 'finance', 'PATCH', '/tenants/1'), false)
  assert.equal(adminCan('admin', 'finance', 'PUT', '/tenants/1/agent-licenses'), true)
  assert.equal(adminCan('admin', 'support', 'PUT', '/tenants/1/agent-licenses'), false)
  assert.equal(adminCan('admin', 'support', 'POST', '/emails'), true)
  assert.equal(adminCan('admin', 'support', 'PUT', '/legal/terminos'), false)
  assert.equal(adminCan('platform', 'finance', 'PATCH', '/invoices/3'), true)
  assert.equal(adminCan('platform', 'support', 'PATCH', '/invoices/3'), false)

  const tenant = (await m.Tenant.findOne({ where: { slug: 'hotel' } }))!
  assert.equal((await api('GET', '/admin/tenants', cookies.readonly)).status, 200)
  const denied = await api('PATCH', `/admin/tenants/${tenant.id}`, cookies.readonly, { name: 'Otro' })
  assert.equal(denied.status, 403)
  assert.equal(denied.body.code, 'admin_role')
  assert.equal((await api('PATCH', `/admin/tenants/${tenant.id}`, cookies.finance, { name: 'Otro' })).status, 403)
  assert.equal((await api('PATCH', `/admin/tenants/${tenant.id}`, cookies.support, { name: 'Hotel Uno' })).status, 200)
  assert.equal((await api('GET', '/admin/team', cookies.support)).status, 403)
  assert.equal((await api('GET', '/platform/notes', cookies.readonly)).status, 200)
  assert.equal((await api('POST', '/platform/notes', cookies.readonly, { tenantId: tenant.id, body: 'Hola' })).status, 403)
  // Todos pueden cerrar su propia sesión.
  assert.equal((await api('GET', '/admin/auth/me', cookies.readonly)).body.admin.adminRole, 'readonly')
})

test('finanzas y sistema: todos los ven, sin secretos; probar el correo es de dueño o soporte', async () => {
  const money = await api('GET', '/admin/finance', cookies.readonly)
  assert.equal(money.status, 200)
  assert.equal(money.body.currencies[0].currency, 'CRC')
  assert.equal(money.body.currencies[0].history.length, 12)
  const status = await api('GET', '/admin/system', cookies.readonly)
  assert.equal(status.status, 200)
  const ids = status.body.checks.map((c: any) => c.id)
  assert.deepEqual(ids, ['database', 'migrations', 'smtp', 'ai', 'n8n', 'waha'])
  assert.equal(status.body.checks[0].state, 'ok')
  assert.ok(!JSON.stringify(status.body).includes(config.jwt.secret))
  assert.equal((await api('POST', '/admin/system/smtp-test', cookies.readonly)).status, 403)
  const test = await api('POST', '/admin/system/smtp-test', cookies.owner)
  assert.equal(test.status, 409)
  assert.match(test.body.error, /SMTP/)
})

test('equipo: el dueño crea, cambia el rol y desactiva; nunca deja al equipo sin dueño', async () => {
  const list = await api('GET', '/admin/team', cookies.owner)
  assert.equal(list.status, 200)
  assert.equal(list.body.items.length, 4)
  assert.ok(list.body.items.every((a: any) => !('passwordHash' in a) && !('totpSecret' in a) && a.twoFactor === false))

  const weak = await api('POST', '/admin/team', cookies.owner, { email: 'nuevo@bva.cr', fullName: 'Nuevo', adminRole: 'support', password: 'corta' })
  assert.equal(weak.status, 400)
  const created = await api('POST', '/admin/team', cookies.owner, { email: 'Nuevo@BVA.cr', fullName: 'Nuevo', adminRole: 'support', password: PASSWORD })
  assert.equal(created.status, 201)
  assert.equal(created.body.admin.email, 'nuevo@bva.cr')
  assert.equal((await api('POST', '/admin/team', cookies.owner, { email: 'nuevo@bva.cr', fullName: 'Otra', adminRole: 'finance', password: PASSWORD })).status, 409)
  assert.equal((await api('POST', '/admin/team', cookies.owner, { email: 'x@bva.cr', fullName: 'X', adminRole: 'jefe', password: PASSWORD })).status, 400)

  // Cambiar el rol cierra sus sesiones: que vuelva a entrar con el permiso nuevo.
  const promoted = await api('PATCH', `/admin/team/${ids.finance}`, cookies.owner, { adminRole: 'support' })
  assert.equal(promoted.status, 200)
  assert.equal((await api('GET', '/admin/auth/me', cookies.finance)).status, 401)

  assert.equal((await api('PATCH', `/admin/team/${ids.owner}`, cookies.owner, { status: 'disabled' })).status, 409)
  assert.equal((await api('PATCH', `/admin/team/${ids.readonly}`, cookies.owner, {})).status, 400)
  const disabled = await api('PATCH', `/admin/team/${ids.readonly}`, cookies.owner, { status: 'disabled' })
  assert.equal(disabled.status, 200)
  assert.equal((await api('GET', '/admin/tenants', cookies.readonly)).status, 401)
  const login = await api('POST', '/admin/auth/login', '', { email: 'readonly@bva.cr', password: PASSWORD })
  assert.equal(login.status, 401)

  const audit = await m.AuditLog.findAll({ where: { action: ['team.create', 'team.update'] } })
  assert.equal(audit.length, 3)
})

test('contraseña propia: pide la actual y cierra las otras sesiones', async () => {
  const other = await cookie(ids.owner)
  assert.equal((await api('POST', '/admin/auth/password', cookies.owner, { currentPassword: 'mala-clave-123', newPassword: 'OtraClave2026!' })).status, 403)
  assert.equal((await api('POST', '/admin/auth/password', cookies.owner, { currentPassword: PASSWORD, newPassword: 'corta' })).status, 400)
  assert.equal((await api('POST', '/admin/auth/password', cookies.owner, { currentPassword: PASSWORD, newPassword: 'OtraClave2026!' })).status, 200)
  assert.equal((await api('GET', '/admin/auth/me', cookies.owner)).status, 200)
  assert.equal((await api('GET', '/admin/auth/me', other)).status, 401)
})

test('segundo factor: se activa con un código, se pide al entrar, no se reusa y el dueño lo puede quitar', async () => {
  const auth = cookies.support
  const setup = await api('POST', '/admin/auth/2fa/setup', auth)
  assert.equal(setup.status, 200)
  assert.match(setup.body.uri, /^otpauth:\/\/totp\/BVA%20Admin%3Asupport%40bva\.cr\?secret=/)
  const stored = await m.SuperAdmin.scope('withPassword').findByPk(ids.support)
  assert.ok(stored!.totpPending && !stored!.totpPending.includes(setup.body.secret), 'el secreto se guarda cifrado')

  assert.equal((await api('POST', '/admin/auth/2fa/enable', auth, { code: '000000' })).status, 422)
  // Un paso atrás: así el código del login (paso actual) no queda "ya usado".
  const enabled = await api('POST', '/admin/auth/2fa/enable', auth, { code: totpCode(setup.body.secret, currentStep() - 1) })
  assert.equal(enabled.status, 200)
  assert.equal(enabled.body.admin.twoFactor, true)

  const noCode = await api('POST', '/admin/auth/login', '', { email: 'support@bva.cr', password: PASSWORD })
  assert.equal(noCode.status, 401)
  assert.equal(noCode.body.code, 'two_factor_required')
  assert.equal(noCode.setCookie, null)
  const wrong = await api('POST', '/admin/auth/login', '', { email: 'support@bva.cr', password: PASSWORD, code: '000000' })
  assert.equal(wrong.body.code, 'two_factor_invalid')
  const code = totpCode(setup.body.secret, currentStep())
  const ok = await api('POST', '/admin/auth/login', '', { email: 'support@bva.cr', password: PASSWORD, code })
  assert.equal(ok.status, 200)
  assert.ok(ok.setCookie)
  const replay = await api('POST', '/admin/auth/login', '', { email: 'support@bva.cr', password: PASSWORD, code })
  assert.equal(replay.body.code, 'two_factor_invalid')

  assert.equal((await api('DELETE', `/admin/team/${ids.support}/2fa`, cookies.support)).status, 403)
  const reset = await api('DELETE', `/admin/team/${ids.support}/2fa`, cookies.owner)
  assert.equal(reset.status, 200)
  assert.equal(reset.body.admin.twoFactor, false)
  assert.equal((await api('POST', '/admin/auth/login', '', { email: 'support@bva.cr', password: PASSWORD })).status, 200)
})

test('el ingreso general (/auth/login) también pide el segundo factor a una cuenta de BVA', async () => {
  const fresh = await api('POST', '/admin/auth/login', '', { email: 'support@bva.cr', password: PASSWORD })
  const session = fresh.setCookie!.split(';')[0]!
  const setup = await api('POST', '/admin/auth/2fa/setup', session)
  assert.equal((await api('POST', '/admin/auth/2fa/enable', session, { code: totpCode(setup.body.secret, currentStep() - 1) })).status, 200)
  const noCode = await api('POST', '/auth/login', '', { email: 'support@bva.cr', password: PASSWORD })
  assert.equal(noCode.status, 401)
  assert.equal(noCode.body.code, 'two_factor_required')
  const ok = await api('POST', '/auth/login', '', { email: 'support@bva.cr', password: PASSWORD, code: totpCode(setup.body.secret, currentStep()) })
  assert.equal(ok.status, 200)
  assert.equal(ok.body.kind, 'super_admin')
})
