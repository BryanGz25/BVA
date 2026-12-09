import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { Sequelize } from 'sequelize'

process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS = '4'
process.env.TRUST_PROXY = '1'
process.env.RATE_LIMIT_LOGIN = '1000'
process.env.LOGIN_MAX_FAILS_USER = '50'
process.env.LOGIN_MAX_FAILS_IP = '500'
process.env.CORS_ORIGIN = 'http://localhost:5173'
process.env.MAIL_LOG = 'off'

const { initModels } = await import('../src/models/index.js')
const { createEnrolledAdmin, fullAdminLogin, TEST_TOTP } = await import('./support/superAdmin.js')
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')
const { devOutbox } = await import('../src/services/mailer.js')
const { runAdmin } = await import('../src/scripts/adminCommand.js')
const { runMaintenance } = await import('../src/services/maintenance.js')
const { codeForStep, stepAt } = await import('../src/utils/totp.js')
const { openSecret } = await import('../src/utils/secretBox.js')

const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(sequelize)
const ORIGIN = 'http://localhost:5173'
const ROOT = { email: 'root@bva.cr', password: 'ClaveMuyLarga2026!' }
const NEW = { email: 'nuevo@bva.cr', password: 'ClaveMuyLarga2026!' }
let server: http.Server
let port = 0

type Reply = { status: number; body: any; cookies: string[] }

function call(method: string, path: string, { body, cookie, ip = '10.7.7.7' }: { body?: unknown; cookie?: string; ip?: string } = {}): Promise<Reply> {
  return new Promise((resolve, reject) => {
    const payload = body === undefined ? undefined : JSON.stringify(body)
    const headers: Record<string, string> = { 'x-forwarded-for': ip, origin: ORIGIN }
    if (cookie) headers.cookie = cookie
    if (payload !== undefined) {
      headers['content-type'] = 'application/json'
      headers['content-length'] = String(Buffer.byteLength(payload))
    }
    const req = http.request({ host: '127.0.0.1', port, method, path: `/api${path}`, headers }, (res) => {
      let text = ''
      res.on('data', (chunk) => (text += chunk))
      res.on('end', () => {
        let parsed: unknown = null
        try { parsed = text ? JSON.parse(text) : null } catch { parsed = text }
        resolve({ status: res.statusCode ?? 0, body: parsed, cookies: res.headers['set-cookie'] ?? [] })
      })
    })
    req.on('error', reject)
    if (payload !== undefined) req.write(payload)
    req.end()
  })
}

const sessionOf = (r: Reply) => r.cookies.find((c) => c.startsWith(`${config.session.cookieName}=`))?.split(';')[0] ?? null
const challengeOf = (r: Reply) => r.cookies.find((c) => c.startsWith('bva_mfa='))?.split(';')[0] ?? null
const wasCleared = (r: Reply, name: string) => r.cookies.some((c) => c.startsWith(`${name}=;`))
/** Los pasos anteriores quedan fuera de la ventana: cada código de prueba se usa una sola vez. */
const resetStep = (email: string) => m.SuperAdmin.update({ totpLastStep: null }, { where: { email } })
const currentCode = () => codeForStep(TEST_TOTP, stepAt(Date.now()))

before(async () => {
  await sequelize.sync({ force: true })
  await createEnrolledAdmin(m.SuperAdmin, { ...ROOT, fullName: 'Root' })
  await m.SuperAdmin.createAdmin({ ...NEW, fullName: 'Nuevo' }, { rounds: 4 })
  server = createApp().listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  port = (server.address() as AddressInfo).port
})
after(() => { server.close() })

test('sin segundo factor configurado, la contraseña NO abre sesión: pide configurarlo', async () => {
  const res = await call('POST', '/admin/auth/login', { body: NEW, ip: '10.7.1.1' })
  assert.equal(res.status, 200)
  assert.equal(res.body.kind, 'mfa_setup')
  assert.equal(sessionOf(res), null, 'no debe haber cookie de sesión')
  const challenge = res.cookies.find((c) => c.startsWith('bva_mfa='))!.toLowerCase()
  assert.match(challenge, /httponly/)
  assert.match(challenge, /samesite=strict/)
  assert.match(challenge, /path=\/api/)
  // Y sin el paso, la API no deja nada: el área de administración sigue cerrada.
  assert.equal((await call('GET', '/admin/auth/me', { ip: '10.7.1.2' })).status, 401)
})

test('configurar: genera el secreto, confirma con un código y entrega 10 códigos de recuperación una vez', async () => {
  const login = await call('POST', '/admin/auth/login', { body: NEW, ip: '10.7.2.1' })
  const cookie = challengeOf(login)!
  const setup = await call('POST', '/admin/auth/mfa/setup', { cookie, ip: '10.7.2.1' })
  assert.equal(setup.status, 200)
  assert.match(setup.body.otpauthUrl, /^otpauth:\/\/totp\//)
  assert.match(setup.body.secret, /^[A-Z2-7]{32}$/)
  // El secreto no queda en claro en la base: solo cifrado.
  const stored = await m.SuperAdmin.scope('withPassword').findOne({ where: { email: NEW.email } })
  assert.notEqual(stored!.totpSecretSealed, setup.body.secret)
  assert.equal(openSecret(stored!.totpSecretSealed!), setup.body.secret)

  const code = codeForStep(setup.body.secret, stepAt(Date.now()))
  const sent = devOutbox.length
  const confirm = await call('POST', '/admin/auth/mfa/confirm', { cookie, body: { code }, ip: '10.7.2.1' })
  assert.equal(confirm.status, 200, JSON.stringify(confirm.body))
  const notice = devOutbox.slice(sent).find((mail) => mail.subject.includes('verificación en dos pasos'))
  assert.equal(notice?.to, NEW.email, 'se avisa por correo que se activó el segundo factor')
  assert.ok(sessionOf(confirm), 'al confirmar se abre la sesión')
  assert.equal(confirm.body.admin.mfaEnabled, true)
  assert.equal(confirm.body.recoveryCodes.length, 10)
  assert.equal(new Set(confirm.body.recoveryCodes).size, 10)
  // Los códigos de recuperación se guardan solo como hash.
  const rows = await m.MfaRecoveryCode.findAll({ where: { superAdminId: stored!.id } })
  assert.equal(rows.length, 10)
  assert.ok(rows.every((r) => !confirm.body.recoveryCodes.includes(r.codeHash)))

  // El paso ya no sirve: no se puede volver a confirmar ni a generar otro secreto con la misma cookie.
  assert.equal((await call('POST', '/admin/auth/mfa/confirm', { cookie, body: { code }, ip: '10.7.2.1' })).status, 401)
  assert.equal((await call('POST', '/admin/auth/mfa/setup', { cookie, ip: '10.7.2.1' })).status, 401)
  assert.equal((await call('GET', '/admin/auth/me', { cookie: sessionOf(confirm)!, ip: '10.7.2.1' })).status, 200)
  await resetStep(NEW.email)
})

test('configurar con un código incorrecto no activa nada ni abre sesión', async () => {
  const other = { email: 'otro@bva.cr', password: 'ClaveMuyLarga2026!' }
  await m.SuperAdmin.createAdmin({ ...other, fullName: 'Otro' }, { rounds: 4 })
  const login = await call('POST', '/admin/auth/login', { body: other, ip: '10.7.14.1' })
  const cookie = challengeOf(login)!
  const setup = await call('POST', '/admin/auth/mfa/setup', { cookie, ip: '10.7.14.1' })
  const real = codeForStep(setup.body.secret, stepAt(Date.now()))
  const wrong = real === '000000' ? '111111' : '000000'
  const res = await call('POST', '/admin/auth/mfa/confirm', { cookie, body: { code: wrong }, ip: '10.7.14.1' })
  assert.equal(res.status, 401)
  assert.equal(sessionOf(res), null)
  const row = await m.SuperAdmin.findOne({ where: { email: other.email } })
  assert.equal(row!.totpEnabledAt, null)
  assert.equal(await m.MfaRecoveryCode.count({ where: { superAdminId: row!.id } }), 0)
  // Ese mismo paso sigue sirviendo con el código correcto (hasta agotar sus cinco intentos).
  const ok = await call('POST', '/admin/auth/mfa/confirm', { cookie, body: { code: real }, ip: '10.7.14.1' })
  assert.equal(ok.status, 200)
})

test('el ingreso general (/auth/login, el de la pantalla de ingreso) tampoco abre sesión al super administrador sin segundo factor', async () => {
  // Con el segundo factor activo: pide el código, no entrega sesión.
  const enrolled = await call('POST', '/auth/login', { body: ROOT, ip: '10.7.17.1' })
  assert.equal(enrolled.status, 200)
  assert.equal(sessionOf(enrolled), null, 'la contraseña sola no abre sesión por la ruta general')
  assert.equal(enrolled.body.kind, 'mfa')
  assert.equal(enrolled.body.admin, undefined)
  assert.ok(challengeOf(enrolled))
  // Y el paso que entrega esa ruta sirve igual que el del ingreso de administrador.
  const ok = await call('POST', '/admin/auth/mfa', { cookie: challengeOf(enrolled)!, body: { code: currentCode() }, ip: '10.7.17.1' })
  assert.equal(ok.status, 200)
  assert.ok(sessionOf(ok))
  await resetStep(ROOT.email)

  // Sin segundo factor configurado: pide configurarlo, tampoco hay sesión.
  const pending = await call('POST', '/auth/login', { body: { email: 'pendiente@bva.cr', password: 'ClaveMuyLarga2026!' }, ip: '10.7.17.2' })
  assert.equal(pending.status, 401, 'el correo no existe todavía')
  await m.SuperAdmin.createAdmin({ email: 'pendiente@bva.cr', password: 'ClaveMuyLarga2026!', fullName: 'Pendiente' }, { rounds: 4 })
  const setup = await call('POST', '/auth/login', { body: { email: 'pendiente@bva.cr', password: 'ClaveMuyLarga2026!' }, ip: '10.7.17.3' })
  assert.equal(setup.status, 200)
  assert.equal(setup.body.kind, 'mfa_setup')
  assert.equal(sessionOf(setup), null)
  // Contraseña incorrecta: el mismo fallo de siempre.
  assert.equal((await call('POST', '/auth/login', { body: { email: ROOT.email, password: 'otra-clave-123456' }, ip: '10.7.17.4' })).status, 401)
})

test('con el segundo factor activo: la contraseña pide el código y no abre sesión', async () => {
  const res = await call('POST', '/admin/auth/login', { body: ROOT, ip: '10.7.3.1' })
  assert.equal(res.status, 200)
  assert.equal(res.body.kind, 'mfa')
  assert.equal(res.body.method, 'totp')
  assert.equal(sessionOf(res), null)
  assert.ok(challengeOf(res))
  assert.equal(JSON.stringify(res.body).includes('token'), false)
})

test('código incorrecto → 401 genérico; el correcto abre sesión y queda en la bitácora como totp', async () => {
  const login = await call('POST', '/admin/auth/login', { body: ROOT, ip: '10.7.4.1' })
  const cookie = challengeOf(login)!
  const wrong = await call('POST', '/admin/auth/mfa', { cookie, body: { code: currentCode() === '000000' ? '111111' : '000000' }, ip: '10.7.4.1' })
  assert.equal(wrong.status, 401)
  assert.equal(wrong.body.error, 'El código no es válido o ya venció. Vuelva a iniciar sesión.')
  const ok = await call('POST', '/admin/auth/mfa', { cookie, body: { code: currentCode() }, ip: '10.7.4.1' })
  assert.equal(ok.status, 200, JSON.stringify(ok.body))
  assert.ok(sessionOf(ok))
  assert.equal(ok.body.admin.email, ROOT.email)
  assert.equal(JSON.stringify(ok.body).includes('passwordHash'), false)
  assert.equal(JSON.stringify(ok.body).includes('totp'), false)
  const log = await m.AuditLog.findOne({ where: { action: 'auth.login.success', entityId: String(ok.body.admin.id) }, order: [['id', 'DESC']] })
  assert.equal((log!.metadata as { method: string }).method, 'totp')
  await resetStep(ROOT.email)
})

test('el mismo código no vale dos veces (protección contra reutilización)', async () => {
  const first = await call('POST', '/admin/auth/login', { body: ROOT, ip: '10.7.5.1' })
  const code = currentCode()
  assert.equal((await call('POST', '/admin/auth/mfa', { cookie: challengeOf(first)!, body: { code }, ip: '10.7.5.1' })).status, 200)
  // Otro ingreso dentro del mismo intervalo de 30 s con el mismo código: rechazado.
  const second = await call('POST', '/admin/auth/login', { body: ROOT, ip: '10.7.5.2' })
  assert.equal((await call('POST', '/admin/auth/mfa', { cookie: challengeOf(second)!, body: { code }, ip: '10.7.5.2' })).status, 401)
  await resetStep(ROOT.email)
})

test('el paso del segundo factor sirve una sola vez: la misma cookie no abre otra sesión', async () => {
  const login = await call('POST', '/admin/auth/login', { body: ROOT, ip: '10.7.16.1' })
  const cookie = challengeOf(login)!
  const first = await call('POST', '/admin/auth/mfa', { cookie, body: { code: currentCode() }, ip: '10.7.16.1' })
  assert.equal(first.status, 200)
  assert.ok(wasCleared(first, 'bva_mfa'), 'la respuesta borra la cookie del paso')
  await resetStep(ROOT.email) // con un código válido y nuevo, el paso ya gastado sigue sin servir
  const second = await call('POST', '/admin/auth/mfa', { cookie, body: { code: currentCode() }, ip: '10.7.16.1' })
  assert.equal(second.status, 401)
  assert.equal(sessionOf(second), null)
  await resetStep(ROOT.email)
})

test('el mismo código usado a la vez en dos ingresos abre solo uno (el reclamo es atómico)', async () => {
  const a = await call('POST', '/admin/auth/login', { body: ROOT, ip: '10.7.15.1' })
  const b = await call('POST', '/admin/auth/login', { body: ROOT, ip: '10.7.15.2' })
  const code = currentCode()
  const [first, second] = await Promise.all([
    call('POST', '/admin/auth/mfa', { cookie: challengeOf(a)!, body: { code }, ip: '10.7.15.1' }),
    call('POST', '/admin/auth/mfa', { cookie: challengeOf(b)!, body: { code }, ip: '10.7.15.2' }),
  ])
  assert.deepEqual([first.status, second.status].sort(), [200, 401])
  await resetStep(ROOT.email)
})

test('sin cookie del segundo factor, o con uno vencido, no hay ingreso', async () => {
  assert.equal((await call('POST', '/admin/auth/mfa', { body: { code: currentCode() }, ip: '10.7.6.1' })).status, 401)
  const login = await call('POST', '/admin/auth/login', { body: ROOT, ip: '10.7.6.2' })
  await m.LoginChallenge.update({ expiresAt: new Date(Date.now() - 1000) }, { where: { purpose: 'admin_totp' } })
  assert.equal((await call('POST', '/admin/auth/mfa', { cookie: challengeOf(login)!, body: { code: currentCode() }, ip: '10.7.6.2' })).status, 401)
  await resetStep(ROOT.email)
})

test('cinco códigos incorrectos agotan el paso: ni el correcto sirve después', async () => {
  const login = await call('POST', '/admin/auth/login', { body: ROOT, ip: '10.7.7.1' })
  const cookie = challengeOf(login)!
  const bad = currentCode() === '000000' ? '111111' : '000000'
  for (let i = 0; i < 5; i++) assert.equal((await call('POST', '/admin/auth/mfa', { cookie, body: { code: bad }, ip: '10.7.7.1' })).status, 401)
  assert.equal((await call('POST', '/admin/auth/mfa', { cookie, body: { code: currentCode() }, ip: '10.7.7.1' })).status, 401)
  await resetStep(ROOT.email)
})

test('cancelar el paso lo deja sin efecto', async () => {
  const login = await call('POST', '/admin/auth/login', { body: ROOT, ip: '10.7.8.1' })
  const cookie = challengeOf(login)!
  assert.equal((await call('POST', '/auth/challenge/cancel', { cookie, ip: '10.7.8.1' })).status, 204)
  assert.equal((await call('POST', '/admin/auth/mfa', { cookie, body: { code: currentCode() }, ip: '10.7.8.1' })).status, 401)
})

test('una IP bloqueada no puede seguir probando el segundo factor (403)', async () => {
  const login = await call('POST', '/admin/auth/login', { body: ROOT, ip: '10.7.9.1' })
  const cookie = challengeOf(login)!
  // Otra IP, sin tráfico previo (el guardia de IP guarda 30 s en caché lo que ya vio de cada una).
  await m.SecurityBlock.blockIp('10.7.9.2', 'prueba')
  for (const path of ['/admin/auth/mfa', '/admin/AUTH/mfa/', '/admin/auth/mfa/setup', '/admin/auth/mfa/confirm']) {
    const res = await call('POST', path, { cookie, body: { code: currentCode() }, ip: '10.7.9.2' })
    assert.equal(res.status, 403, path)
    assert.equal(sessionOf(res), null)
  }
})

test('las rutas de administración siguen exigiendo sesión, aunque haya un paso pendiente', async () => {
  const login = await call('POST', '/admin/auth/login', { body: ROOT, ip: '10.7.10.1' })
  assert.equal((await call('GET', '/admin/dashboard', { cookie: challengeOf(login)!, ip: '10.7.10.1' })).status, 401)
})

test('código de recuperación: sirve una sola vez, abre sesión y avisa por correo', async () => {
  // Configura al usuario NEW con códigos de recuperación conocidos (los guarda como hash, como en producción).
  const { hashRecoveryCode } = await import('../src/utils/recoveryCodes.js')
  await m.MfaRecoveryCode.destroy({ where: {} })
  await m.MfaRecoveryCode.create({ superAdminId: (await m.SuperAdmin.findOne({ where: { email: ROOT.email } }))!.id, codeHash: hashRecoveryCode('ABCD-2345') })

  const login = await call('POST', '/admin/auth/login', { body: ROOT, ip: '10.7.11.1' })
  const before = devOutbox.length
  const ok = await call('POST', '/admin/auth/mfa', { cookie: challengeOf(login)!, body: { code: 'abcd-2345' }, ip: '10.7.11.1' })
  assert.equal(ok.status, 200, JSON.stringify(ok.body))
  const notice = devOutbox.slice(before).find((mail) => mail.subject.includes('código de recuperación'))
  assert.ok(notice, 'se avisa al super administrador')
  assert.equal(notice!.to, ROOT.email)

  const again = await call('POST', '/admin/auth/login', { body: ROOT, ip: '10.7.11.2' })
  assert.equal((await call('POST', '/admin/auth/mfa', { cookie: challengeOf(again)!, body: { code: 'ABCD2345' }, ip: '10.7.11.2' })).status, 401)
  const log = await m.AuditLog.findOne({ where: { action: 'auth.login.success' }, order: [['id', 'DESC']] })
  assert.equal((log!.metadata as { method: string }).method, 'recovery_code')
})

test('regenerar los códigos exige sesión, contraseña y código de la app; los anteriores dejan de valer', async () => {
  const login = await call('POST', '/admin/auth/login', { body: ROOT, ip: '10.7.12.1' })
  const session = sessionOf(await call('POST', '/admin/auth/mfa', { cookie: challengeOf(login)!, body: { code: currentCode() }, ip: '10.7.12.1' }))!
  await resetStep(ROOT.email)

  assert.equal((await call('POST', '/admin/auth/mfa/recovery-codes', { body: { password: ROOT.password, code: currentCode() }, ip: '10.7.12.1' })).status, 401, 'sin sesión')
  const badPassword = await call('POST', '/admin/auth/mfa/recovery-codes', { cookie: session, body: { password: 'otra-clave-123456', code: currentCode() }, ip: '10.7.12.1' })
  assert.equal(badPassword.status, 401)
  await resetStep(ROOT.email)
  const ok = await call('POST', '/admin/auth/mfa/recovery-codes', { cookie: session, body: { password: ROOT.password, code: currentCode() }, ip: '10.7.12.1' })
  assert.equal(ok.status, 200, JSON.stringify(ok.body))
  assert.equal(ok.body.recoveryCodes.length, 10)
  const { hashRecoveryCode } = await import('../src/utils/recoveryCodes.js')
  assert.equal(await m.MfaRecoveryCode.count(), 10, 'los anteriores se borran')
  assert.equal(await m.MfaRecoveryCode.count({ where: { codeHash: hashRecoveryCode('ABCD-2345') } }), 0)
  for (const code of ok.body.recoveryCodes as string[]) assert.equal(await m.MfaRecoveryCode.count({ where: { codeHash: hashRecoveryCode(code), usedAt: null } }), 1)
})

test('quitar el segundo factor (herramienta del servidor) cierra las sesiones y obliga a configurarlo otra vez', async () => {
  const root = await m.SuperAdmin.findOne({ where: { email: ROOT.email } })
  const session = sessionOf(await fullAdminLogin(m.SuperAdmin, (path, o) => call('POST', path, { body: o.body, cookie: o.cookie ?? undefined, ip: '10.7.13.1' }), ROOT, '10.7.13.1'))!
  assert.equal((await call('GET', '/admin/auth/me', { cookie: session, ip: '10.7.13.1' })).status, 200)
  await runAdmin(['mfa-reset', ROOT.email]) // la herramienta del servidor: npm run admin -- mfa-reset <correo>
  assert.equal((await call('GET', '/admin/auth/me', { cookie: session, ip: '10.7.13.1' })).status, 401)
  const next = await call('POST', '/admin/auth/login', { body: ROOT, ip: '10.7.13.2' })
  assert.equal(next.body.kind, 'mfa_setup')
  assert.equal(await m.MfaRecoveryCode.count({ where: { superAdminId: root!.id } }), 0)
  assert.ok(await m.AuditLog.findOne({ where: { action: 'auth.mfa.reset', entityId: String(root!.id) } }))
  const after = await m.SuperAdmin.scope('withPassword').findByPk(root!.id)
  assert.equal(after!.totpSecretSealed, null)
  assert.equal(after!.totpEnabledAt, null)
})

test('la limpieza periódica borra los pasos de ingreso vencidos hace más de un día y deja los recientes', async () => {
  const day = 24 * 3_600_000
  const make = (hash: string, expiresAt: Date) => m.LoginChallenge.create({ tokenHash: hash.padEnd(64, '0'), purpose: 'admin_totp', expiresAt })
  await make('viejo', new Date(Date.now() - 2 * day))
  await make('reciente', new Date(Date.now() - 1000))
  await m.OauthFlow.create({ cookieHash: 'a'.repeat(64), stateHash: 'b'.repeat(64), codeVerifierSealed: 'x', nonceSealed: 'y', expiresAt: new Date(Date.now() - 2 * day) })
  await runMaintenance()
  assert.equal(await m.LoginChallenge.count({ where: { tokenHash: 'viejo'.padEnd(64, '0') } }), 0)
  assert.equal(await m.LoginChallenge.count({ where: { tokenHash: 'reciente'.padEnd(64, '0') } }), 1)
  assert.equal(await m.OauthFlow.count({ where: { cookieHash: 'a'.repeat(64) } }), 0)
})
