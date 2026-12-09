import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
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
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')
const { devOutbox, appUrl } = await import('../src/services/mailer.js')
type GoogleVerifier = import('../src/services/googleLogin.js').GoogleVerifier
type GoogleIdentity = import('../src/services/googleLogin.js').GoogleIdentity

const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(sequelize)
const ORIGIN = 'http://localhost:5173'
let server: http.Server
let port = 0

/* ───────── Google falso: sin red, pero con el PKCE y el nonce verificados de verdad ───────── */

let lastStart = { state: '', codeChallenge: '', nonce: '' }
/** Lo que «devuelve Google» para cada código; recibe el nonce del inicio para poder falsearlo. */
const identities = new Map<string, (nonce: string) => GoogleIdentity>()
const fake: GoogleVerifier = {
  authorizationUrl(input) {
    lastStart = input
    return `https://accounts.google.test/auth?state=${input.state}&nonce=${input.nonce}`
  },
  async exchange({ code, codeVerifier }) {
    // Google comprueba que el verificador PKCE corresponda al desafío enviado en el inicio.
    if (createHash('sha256').update(codeVerifier).digest('base64url') !== lastStart.codeChallenge) throw new Error('PKCE no coincide')
    const make = identities.get(code)
    if (!make) throw new Error('código desconocido')
    return make(lastStart.nonce)
  },
}

type Reply = { status: number; body: any; headers: http.IncomingHttpHeaders; cookies: string[]; location: string | null }

function call(method: string, path: string, { body, cookie, ip = '10.8.8.8' }: { body?: unknown; cookie?: string | null; ip?: string } = {}): Promise<Reply> {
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
        resolve({ status: res.statusCode ?? 0, body: parsed, headers: res.headers, cookies: res.headers['set-cookie'] ?? [], location: res.headers.location ?? null })
      })
    })
    req.on('error', reject)
    if (payload !== undefined) req.write(payload)
    req.end()
  })
}

const pair = (r: Reply, name: string) => r.cookies.find((c) => c.startsWith(`${name}=`) && !/max-age=0|expires=thu, 01 jan 1970/i.test(c))?.split(';')[0] ?? null
const sessionOf = (r: Reply) => pair(r, config.session.cookieName)
const challengeOf = (r: Reply) => pair(r, 'bva_mfa')
const wasCleared = (r: Reply, name: string) => r.cookies.some((c) => c.startsWith(`${name}=;`) || (c.startsWith(`${name}=`) && /expires=thu, 01 jan 1970/i.test(c)))
const stateOf = (r: Reply) => new URL(r.location!).searchParams.get('state')!

let seq = 0
/** Una empresa con un dueño, con datos únicos para que las pruebas no se pisen. */
async function makeUser(email: string, { status = 'active', tenantStatus = 'active', slug }: { status?: string; tenantStatus?: string; slug?: string } = {}) {
  const key = slug ?? `emp-${++seq}`
  const tenant = await m.Tenant.create({ slug: key, name: `Empresa ${key}`, status: tenantStatus as never })
  const user = await m.User.createUser({ tenantId: tenant.id, email, password: 'ClaveSegura2026', fullName: 'Ana Rojas', role: 'owner' }, { rounds: 4 })
  if (status !== 'active') await m.User.update({ status: status as never }, { where: { id: user.id } })
  return { tenant, user }
}

const ident = (sub: string, email: string, overrides: Partial<GoogleIdentity> = {}) => (nonce: string): GoogleIdentity => ({ sub, email, emailVerified: true, nonce, ...overrides })

/** Inicio + vuelta de Google con ese código. Devuelve cada respuesta. */
async function through(code: string, ip: string) {
  const start = await call('GET', '/auth/google/start', { ip })
  const oauth = pair(start, 'bva_oauth')!
  const back = await call('GET', `/auth/google/callback?code=${code}&state=${stateOf(start)}`, { cookie: oauth, ip })
  return { start, oauth, back }
}

const lastCodeTo = (to: string): string | null => {
  const mail = [...devOutbox].reverse().find((x) => x.to === to && x.subject === 'Su código para ingresar a BVA')
  return mail?.text.match(/con Google es: (\d{6})/)?.[1] ?? null
}
const wrongCode = (real: string) => (real === '000000' ? '111111' : '000000')

before(async () => {
  await sequelize.sync({ force: true })
  server = createApp({ google: fake }).listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  port = (server.address() as AddressInfo).port
})
after(() => { server.close() })

test('el inicio con Google aparece disponible y la redirección lleva state, nonce y PKCE', async () => {
  assert.deepEqual((await call('GET', '/auth/methods')).body, { google: true })
  const start = await call('GET', '/auth/google/start', { ip: '10.8.1.1' })
  assert.equal(start.status, 302)
  assert.match(start.location!, /^https:\/\/accounts\.google\.test\/auth\?state=/)
  assert.ok(lastStart.state.length >= 40 && lastStart.nonce.length >= 40 && lastStart.codeChallenge.length >= 40)
  const cookie = start.cookies.find((c) => c.startsWith('bva_oauth='))!.toLowerCase()
  assert.match(cookie, /httponly/)
  assert.match(cookie, /samesite=lax/) // Google vuelve con una navegación desde otro sitio: Strict no viajaría
  assert.match(cookie, /path=\/api\/auth\/google/)
  assert.equal(sessionOf(start), null)
  // En la base no queda nada en claro: ni el state, ni el verificador PKCE, ni el nonce.
  const flow = await m.OauthFlow.findOne({ order: [['id', 'DESC']] })
  assert.notEqual(flow!.stateHash, lastStart.state)
  assert.equal(JSON.stringify(flow!.toJSON()).includes(lastStart.nonce), false)
  assert.equal(JSON.stringify(flow!.toJSON()).includes(lastStart.state), false)
})

test('flujo completo: Google → código al correo → sesión; la cuenta queda vinculada a su sub', async () => {
  const { user } = await makeUser('ana@selva.cr')
  identities.set('ok-1', ident('google-sub-ana', 'ana@selva.cr'))
  const { back } = await through('ok-1', '10.8.2.1')
  assert.equal(back.status, 302)
  assert.equal(back.location, `${appUrl}/ingresar?google=code`)
  assert.equal(sessionOf(back), null, 'volver de Google no abre sesión')
  const challenge = challengeOf(back)!
  assert.ok(challenge)
  assert.match(back.cookies.find((c) => c.startsWith('bva_mfa='))!.toLowerCase(), /samesite=strict/)

  const code = lastCodeTo('ana@selva.cr')!
  assert.match(code, /^\d{6}$/)
  const pending = await call('GET', '/auth/google/pending', { cookie: challenge, ip: '10.8.2.1' })
  assert.deepEqual({ step: pending.body.step, email: pending.body.email }, { step: 'code', email: 'a***@selva.cr' })

  const wrong = await call('POST', '/auth/google/verify', { cookie: challenge, body: { code: wrongCode(code) }, ip: '10.8.2.1' })
  assert.equal(wrong.status, 401)
  assert.equal(sessionOf(wrong), null)

  const ok = await call('POST', '/auth/google/verify', { cookie: challenge, body: { code }, ip: '10.8.2.1' })
  assert.equal(ok.status, 200, JSON.stringify(ok.body))
  assert.equal(ok.body.kind, 'user')
  assert.equal(ok.body.user.email, 'ana@selva.cr')
  assert.equal(JSON.stringify(ok.body).includes('google-sub-ana'), false)
  const session = sessionOf(ok)!
  assert.ok(session)
  assert.equal((await call('GET', '/auth/me', { cookie: session, ip: '10.8.2.1' })).status, 200)

  const linked = await m.User.findOne({ attributes: { include: ['googleSub'] }, where: { id: user.id } })
  assert.equal(linked!.googleSub, 'google-sub-ana')
  const log = await m.AuditLog.findOne({ where: { action: 'auth.login.success', entityId: String(user.id) }, order: [['id', 'DESC']] })
  assert.equal((log!.metadata as { method: string }).method, 'google')

  // El paso es de un solo uso: el mismo código no abre otra sesión.
  assert.equal((await call('POST', '/auth/google/verify', { cookie: challenge, body: { code }, ip: '10.8.2.1' })).status, 401)
})

test('la vuelta de Google no se puede repetir (el intento sirve una vez)', async () => {
  await makeUser('rep@selva.cr')
  identities.set('rep-1', ident('sub-rep', 'rep@selva.cr'))
  const { start, oauth } = await through('rep-1', '10.8.3.1')
  const again = await call('GET', `/auth/google/callback?code=rep-1&state=${stateOf(start)}`, { cookie: oauth, ip: '10.8.3.1' })
  assert.equal(again.location, `${appUrl}/ingresar?google=error`)
  assert.equal(challengeOf(again), null)
})

test('un state que no coincide, sin cookie o vencido se rechaza, y gasta el intento', async () => {
  await makeUser('state@selva.cr')
  identities.set('st-1', ident('sub-st', 'state@selva.cr'))
  const bad = await call('GET', '/auth/google/start', { ip: '10.8.4.1' })
  const oauth = pair(bad, 'bva_oauth')!
  const wrongState = await call('GET', '/auth/google/callback?code=st-1&state=inventado', { cookie: oauth, ip: '10.8.4.1' })
  assert.equal(wrongState.location, `${appUrl}/ingresar?google=error`)
  // Con el state correcto, pero después de un intento fallido: ya no sirve.
  const retry = await call('GET', `/auth/google/callback?code=st-1&state=${stateOf(bad)}`, { cookie: oauth, ip: '10.8.4.1' })
  assert.equal(retry.location, `${appUrl}/ingresar?google=error`)

  const noCookie = await call('GET', '/auth/google/start', { ip: '10.8.4.2' })
  assert.equal((await call('GET', `/auth/google/callback?code=st-1&state=${stateOf(noCookie)}`, { ip: '10.8.4.2' })).location, `${appUrl}/ingresar?google=error`)

  const expired = await call('GET', '/auth/google/start', { ip: '10.8.4.3' })
  await m.OauthFlow.update({ expiresAt: new Date(Date.now() - 1000) }, { where: {} })
  assert.equal((await call('GET', `/auth/google/callback?code=st-1&state=${stateOf(expired)}`, { cookie: pair(expired, 'bva_oauth')!, ip: '10.8.4.3' })).location, `${appUrl}/ingresar?google=error`)
  // Google avisa que la persona canceló.
  const cancelled = await call('GET', '/auth/google/start', { ip: '10.8.4.4' })
  assert.equal((await call('GET', `/auth/google/callback?error=access_denied&state=${stateOf(cancelled)}`, { cookie: pair(cancelled, 'bva_oauth')!, ip: '10.8.4.4' })).location, `${appUrl}/ingresar?google=error`)
})

test('se rechaza un id_token con otro nonce, o con el correo sin verificar', async () => {
  await makeUser('nonce@selva.cr')
  identities.set('nn-1', ident('sub-nn', 'nonce@selva.cr', { nonce: 'otro-nonce' }))
  identities.set('nn-2', (nonce) => ({ sub: 'sub-nn', email: 'nonce@selva.cr', emailVerified: false, nonce }))
  identities.set('nn-3', ident('sub-nn', 'nonce@selva.cr', { nonce: null }))
  for (const code of ['nn-1', 'nn-2', 'nn-3']) {
    const { back } = await through(code, '10.8.5.1')
    assert.equal(back.location, `${appUrl}/ingresar?google=error`, code)
    assert.equal(challengeOf(back), null, code)
  }
  assert.equal(lastCodeTo('nonce@selva.cr'), null, 'no se envía ningún código')
})

test('un correo sin cuenta, o el de un super administrador, no entra por Google', async () => {
  identities.set('un-1', ident('sub-nadie', 'nadie@selva.cr'))
  const unknown = await through('un-1', '10.8.6.1')
  assert.equal(unknown.back.location, `${appUrl}/ingresar?google=error`)
  const log = await m.AuditLog.findOne({ where: { action: 'auth.google.no_account' } })
  assert.ok(log)

  await m.SuperAdmin.createAdmin({ email: 'root@bva.cr', password: 'ClaveMuyLarga2026!', fullName: 'Root' }, { rounds: 4 })
  identities.set('un-2', ident('sub-root', 'root@bva.cr'))
  const admin = await through('un-2', '10.8.6.2')
  assert.equal(admin.back.location, `${appUrl}/ingresar?google=error`)
  assert.equal(sessionOf(admin.back), null)
  assert.equal(lastCodeTo('root@bva.cr'), null)
})

test('no entran cuentas desactivadas, bloqueadas, de empresas suspendidas o de otra cuenta de Google', async () => {
  await makeUser('off@selva.cr', { status: 'disabled' })
  await makeUser('susp@selva.cr', { tenantStatus: 'suspended' })
  const blocked = await makeUser('bloq@selva.cr')
  await m.SecurityBlock.blockUser('user', blocked.user.id, 'bloq@selva.cr', 'prueba')
  const linked = await makeUser('vinc@selva.cr')
  await m.User.update({ googleSub: 'sub-original' }, { where: { id: linked.user.id } })

  const cases: [string, string, string][] = [
    ['gg-1', 'sub-1', 'off@selva.cr'],
    ['gg-2', 'sub-2', 'susp@selva.cr'],
    ['gg-3', 'sub-3', 'bloq@selva.cr'],
    ['gg-4', 'sub-intruso', 'vinc@selva.cr'], // mismo correo, otra cuenta de Google
  ]
  for (const [code, sub, email] of cases) {
    identities.set(code, ident(sub, email))
    const { back } = await through(code, '10.8.7.1')
    assert.equal(back.location, `${appUrl}/ingresar?google=error`, email)
    assert.equal(lastCodeTo(email), null, email)
  }
  // La cuenta correcta de Google sí entra a esa misma cuenta.
  identities.set('gg-5', ident('sub-original', 'vinc@selva.cr'))
  assert.equal((await through('gg-5', '10.8.7.2')).back.location, `${appUrl}/ingresar?google=code`)
})

test('si la cuenta se vincula a otro Google mientras el código está pendiente, el código ya no sirve', async () => {
  const { user } = await makeUser('carrera@selva.cr')
  identities.set('ca-1', ident('sub-a', 'carrera@selva.cr'))
  const { back } = await through('ca-1', '10.8.14.1')
  const cookie = challengeOf(back)!
  const code = lastCodeTo('carrera@selva.cr')!
  await m.User.update({ googleSub: 'sub-b' }, { where: { id: user.id } })
  const res = await call('POST', '/auth/google/verify', { cookie, body: { code }, ip: '10.8.14.1' })
  assert.equal(res.status, 401)
  assert.equal(sessionOf(res), null)
})

test('el correo se compara sin importar mayúsculas', async () => {
  await makeUser('mayus@selva.cr')
  identities.set('mm-1', ident('sub-mm', 'MAYUS@Selva.CR'))
  assert.equal((await through('mm-1', '10.8.8.1')).back.location, `${appUrl}/ingresar?google=code`)
})

test('si el correo está en varias empresas se pide elegir una antes de enviar el código', async () => {
  const a = await makeUser('multi@dos.cr', { slug: 'norte' })
  await m.Tenant.create({ slug: 'sur', name: 'Empresa Sur', status: 'active' }).then((t) =>
    m.User.createUser({ tenantId: t.id, email: 'multi@dos.cr', password: 'ClaveSegura2026', fullName: 'Ana', role: 'agent' }, { rounds: 4 }),
  )
  identities.set('mt-1', ident('sub-mt', 'multi@dos.cr'))
  const { back } = await through('mt-1', '10.8.9.1')
  assert.equal(back.location, `${appUrl}/ingresar?google=choose`)
  assert.equal(lastCodeTo('multi@dos.cr'), null, 'todavía no se manda el código')
  const cookie = challengeOf(back)!
  const pending = await call('GET', '/auth/google/pending', { cookie, ip: '10.8.9.1' })
  assert.equal(pending.body.step, 'choose')
  assert.deepEqual(pending.body.tenants.map((t: { slug: string }) => t.slug).sort(), ['norte', 'sur'])
  assert.equal(JSON.stringify(pending.body).includes('"userId"'), false)

  assert.equal((await call('POST', '/auth/google/choose', { cookie, body: { tenantSlug: 'otra' }, ip: '10.8.9.1' })).status, 400)
  assert.equal((await call('POST', '/auth/google/choose', { cookie, body: { tenantSlug: 'NO VÁLIDO!' }, ip: '10.8.9.1' })).status, 400)
  const chosen = await call('POST', '/auth/google/choose', { cookie, body: { tenantSlug: 'norte' }, ip: '10.8.9.1' })
  assert.equal(chosen.status, 200)
  const next = challengeOf(chosen)!
  const verified = await call('POST', '/auth/google/verify', { cookie: next, body: { code: lastCodeTo('multi@dos.cr')! }, ip: '10.8.9.1' })
  assert.equal(verified.status, 200)
  assert.equal(String(verified.body.user.tenantId), String(a.tenant.id), 'entra a la empresa elegida')
  // El paso de elegir tampoco se puede repetir.
  assert.equal((await call('POST', '/auth/google/choose', { cookie, body: { tenantSlug: 'sur' }, ip: '10.8.9.1' })).status, 401)
})

test('cinco códigos incorrectos agotan el paso, y quedan como intentos fallidos', async () => {
  const { user } = await makeUser('intentos@selva.cr')
  identities.set('in-1', ident('sub-in', 'intentos@selva.cr'))
  const { back } = await through('in-1', '10.8.10.1')
  const cookie = challengeOf(back)!
  const code = lastCodeTo('intentos@selva.cr')!
  for (let i = 0; i < 5; i++) assert.equal((await call('POST', '/auth/google/verify', { cookie, body: { code: wrongCode(code) }, ip: '10.8.10.1' })).status, 401)
  assert.equal((await call('POST', '/auth/google/verify', { cookie, body: { code }, ip: '10.8.10.1' })).status, 401, 'ni el correcto sirve después')
  const failures = await m.LoginAttempt.count({ where: { subjectId: user.id, success: false } })
  assert.equal(failures, 5)
})

test('reenviar el código: con pausa y con tope; el código anterior deja de valer', async () => {
  await makeUser('reenvio@selva.cr')
  identities.set('re-1', ident('sub-re', 'reenvio@selva.cr'))
  const { back } = await through('re-1', '10.8.11.1')
  const cookie = challengeOf(back)!
  const first = lastCodeTo('reenvio@selva.cr')!
  assert.equal((await call('POST', '/auth/google/resend', { cookie, ip: '10.8.11.1' })).status, 429, 'hay que esperar un minuto')

  const later = async () => m.LoginChallenge.update({ lastSentAt: new Date(Date.now() - 61_000) }, { where: { purpose: 'google_code', usedAt: null } })
  await later()
  const sentBefore = devOutbox.length
  assert.equal((await call('POST', '/auth/google/resend', { cookie, ip: '10.8.11.1' })).status, 204)
  assert.equal(devOutbox.length, sentBefore + 1)
  const second = lastCodeTo('reenvio@selva.cr')!
  if (second !== first) assert.equal((await call('POST', '/auth/google/verify', { cookie, body: { code: first }, ip: '10.8.11.1' })).status, 401, 'el código viejo ya no sirve')

  for (let i = 0; i < 2; i++) {
    await later()
    assert.equal((await call('POST', '/auth/google/resend', { cookie, ip: '10.8.11.1' })).status, 204)
  }
  await later()
  const over = await call('POST', '/auth/google/resend', { cookie, ip: '10.8.11.1' })
  assert.equal(over.status, 429)
  assert.match(over.body.error, /varios códigos/)
  assert.equal((await call('POST', '/auth/google/resend', { ip: '10.8.11.2' })).status, 401, 'sin paso no hay reenvío')
})

test('un paso vencido o cancelado no abre sesión', async () => {
  await makeUser('vence@selva.cr')
  identities.set('ve-1', ident('sub-ve', 'vence@selva.cr'))
  const { back } = await through('ve-1', '10.8.12.1')
  const cookie = challengeOf(back)!
  const code = lastCodeTo('vence@selva.cr')!
  const cancel = await call('POST', '/auth/challenge/cancel', { cookie, ip: '10.8.12.1' })
  assert.equal(cancel.status, 204)
  assert.ok(wasCleared(cancel, 'bva_mfa'))
  assert.equal((await call('POST', '/auth/google/verify', { cookie, body: { code }, ip: '10.8.12.1' })).status, 401)

  await makeUser('vence2@selva.cr')
  identities.set('ve-2', ident('sub-ve2', 'vence2@selva.cr'))
  const two = await through('ve-2', '10.8.12.2')
  await m.LoginChallenge.update({ expiresAt: new Date(Date.now() - 1000) }, { where: { purpose: 'google_code', usedAt: null } })
  assert.equal((await call('POST', '/auth/google/verify', { cookie: challengeOf(two.back)!, body: { code: lastCodeTo('vence2@selva.cr')! }, ip: '10.8.12.2' })).status, 401)
  assert.equal((await call('GET', '/auth/google/pending', { cookie: challengeOf(two.back)!, ip: '10.8.12.2' })).status, 404)
})

test('el código solo es de seis dígitos: lo demás se rechaza antes de tocar nada', async () => {
  for (const code of ['', '12345', '1234567', 'abcdef', 'x'.repeat(500)]) {
    assert.equal((await call('POST', '/auth/google/verify', { cookie: 'bva_mfa=x', body: { code }, ip: '10.8.13.1' })).status, 400, code.slice(0, 8))
  }
})

test('sin configuración de Google el botón se oculta y las rutas responden 404', async () => {
  const off = createApp({ google: null }).listen(0, '127.0.0.1')
  await new Promise((resolve) => off.once('listening', resolve))
  const offPort = (off.address() as AddressInfo).port
  const get = (path: string) => fetch(`http://127.0.0.1:${offPort}/api${path}`, { redirect: 'manual' })
  try {
    assert.deepEqual(await (await get('/auth/methods')).json(), { google: false })
    assert.equal((await get('/auth/google/start')).status, 404)
    assert.equal((await get('/auth/google/callback?code=x&state=y')).status, 302) // vuelve a la web con ?google=error
    assert.equal((await get('/auth/google/callback?code=x&state=y')).headers.get('location'), `${appUrl}/ingresar?google=error`)
  } finally {
    off.close()
    createApp({ google: fake }) // restaura el verificador falso para el resto
  }
})
