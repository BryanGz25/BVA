import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { Sequelize } from 'sequelize'

process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS ??= '4'

const { initModels } = await import('../src/models/index.js')
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')
const { parseWaha } = await import('../src/config/waha.js')
const { signSessionToken } = await import('../src/utils/jwt.js')
const { createWahaSessions, phoneOf } = await import('../src/services/wahaSessions.js')
const { setWahaSessionsForTests, sessionNameFor } = await import('../src/services/whatsappConnection.js')
const { createWahaStore, receiveSignedWaha, WAHA_ROLES } = await import('../src/services/wahaService.js')

const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(sequelize)

/** WAHA simulado: guarda qué pidió BVA y el estado de cada sesión. */
const calls: string[] = []
const live = new Map<string, 'SCAN_QR_CODE' | 'WORKING'>()
setWahaSessionsForTests({
  async status(session) {
    const state = live.get(session)
    return state ? { state, phone: state === 'WORKING' ? '+50688887777' : null, name: null } : { state: 'missing', phone: null, name: null }
  },
  async start(session) {
    calls.push(`start:${session}`)
    live.set(session, 'SCAN_QR_CODE')
  },
  async qr(session) {
    calls.push(`qr:${session}`)
    return live.get(session) === 'SCAN_QR_CODE' ? 'data:image/png;base64,iVBORw0KGgo=' : null
  },
  async remove(session) {
    calls.push(`remove:${session}`)
    live.delete(session)
  },
})

let server: Server
let baseUrl = ''
const auth = {} as Record<'owner' | 'agent' | 'other' | 'root', string>
const ids = {} as Record<'clinic' | 'other' | 'bva', string>

async function cookie(kind: 'user' | 'super_admin', id: unknown, tenantId: unknown, role: string): Promise<string> {
  const t = tenantId === null ? null : String(tenantId)
  const session = await m.Session.start({ kind, subjectId: String(id), tenantId: t, ip: '127.0.0.1', userAgent: 'test' })
  return `${config.session.cookieName}=${signSessionToken({ subjectId: String(id), sessionId: session.id, kind, tenantId: t, role }, session.expiresAt, config.jwt)}`
}

async function api(method: string, path: string, who: keyof typeof auth, body?: unknown) {
  const response = await fetch(`${baseUrl}/api${path}`, {
    method,
    headers: { 'content-type': 'application/json', cookie: auth[who], origin: config.corsOrigins[0]! },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  return { status: response.status, body: (await response.json()) as Record<string, any> }
}

before(async () => {
  await sequelize.sync({ force: true })
  const clinic = await m.Tenant.create({ slug: 'clinica-wa', name: 'Clínica', status: 'active' })
  const other = await m.Tenant.create({ slug: 'otra-wa', name: 'Otra', status: 'active' })
  const bva = await m.Tenant.create({ slug: 'bva', name: 'BVA', status: 'active', isPlatform: true })
  Object.assign(ids, { clinic: String(clinic.id), other: String(other.id), bva: String(bva.id) })
  const user = (tenantId: unknown, email: string, role: string) =>
    m.User.createUser({ tenantId: String(tenantId), email, password: 'ClaveSegura2026', fullName: `Persona ${role}`, role }, { rounds: 4 })
  const root = await m.SuperAdmin.createAdmin({ email: 'root@bva.cr', fullName: 'Root', password: 'ClaveSegura2026' }, { rounds: 4 })
  Object.assign(auth, {
    owner: await cookie('user', (await user(clinic.id, 'duena@clinica.cr', 'owner')).id, clinic.id, 'owner'),
    agent: await cookie('user', (await user(clinic.id, 'colab@clinica.cr', 'agent')).id, clinic.id, 'agent'),
    other: await cookie('user', (await user(other.id, 'dueno@otra.cr', 'owner')).id, other.id, 'owner'),
    root: await cookie('super_admin', root.id, null, 'super_admin'),
  })
  server = createApp({ waha: null }).listen(0)
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

after(async () => {
  setWahaSessionsForTests(null)
  server.close()
  await sequelize.close()
})

test('sin el servicio activo la empresa lo ve apagado y no puede conectar', async () => {
  const view = await api('GET', '/waha/connection', 'owner')
  assert.equal(view.status, 200)
  assert.equal(view.body.connection.enabled, false)
  assert.equal(view.body.connection.state, 'off')
  assert.equal(view.body.connection.monthlyPrice, '9900.00')
  assert.equal((await api('POST', '/waha/connection/start', 'owner')).status, 403)
  assert.equal(calls.length, 0)
})

test('solo dueño y administrador manejan la conexión', async () => {
  assert.equal((await api('GET', '/waha/connection', 'agent')).status, 403)
  assert.equal((await api('GET', `/admin/tenants/${ids.clinic}/whatsapp`, 'owner')).status, 403)
})

test('BVA activa el servicio y la empresa conecta su número con el QR', async () => {
  const on = await api('PUT', `/admin/tenants/${ids.clinic}/whatsapp`, 'root', { enabled: true, monthlyPrice: 12_900 })
  assert.equal(on.status, 200)
  assert.equal(on.body.connection.enabled, true)
  assert.equal(on.body.connection.monthlyPrice, '12900.00')
  assert.equal(on.body.connection.state, 'missing')

  const started = await api('POST', '/waha/connection/start', 'owner')
  assert.equal(started.status, 200)
  assert.equal(started.body.connection.state, 'SCAN_QR_CODE')
  assert.deepEqual(calls, [`start:${sessionNameFor(ids.clinic)}`])
  const qr = await api('GET', '/waha/connection/qr', 'owner')
  assert.match(qr.body.qr, /^data:image\/png;base64,/)

  // La otra empresa sigue sin servicio: no ve ni toca la sesión de la clínica.
  const other = await api('GET', '/waha/connection', 'other')
  assert.equal(other.body.connection.enabled, false)
  assert.equal((await api('GET', '/waha/connection/qr', 'other')).status, 403)

  const entries = await m.AuditLog.findAll({ where: { action: ['whatsapp.service', 'whatsapp.connect'] } })
  assert.equal(entries.length, 2)
})

test('la empresa elige la función del bot y no puede inventar otra', async () => {
  assert.equal((await api('PATCH', '/waha/connection', 'owner', { purpose: 'spam' })).status, 400)
  const sales = await api('PATCH', '/waha/connection', 'owner', { purpose: 'sales' })
  assert.equal(sales.status, 200)
  assert.equal(sales.body.connection.purpose, 'sales')
})

test('el mensaje firmado va a la empresa dueña de la sesión, sin WAHA_SESSIONS', async () => {
  const waha = parseWaha({ secret: 'clave-hmac-de-waha-para-las-pruebas', baseUrl: 'http://waha:3000', apiKey: 'k' }, false)!
  const event = (session: string, id: string) => {
    const raw = Buffer.from(JSON.stringify({ event: 'message', session, payload: { id, from: '50677776666@c.us', fromMe: false, body: 'Hola, ¿precio?' } }))
    return [raw, createHmac('sha512', waha.secret).update(raw).digest('hex')] as const
  }
  const stored = await receiveSignedWaha(waha, ...event(sessionNameFor(ids.clinic), 'w1'))
  assert.deepEqual(stored.map((s) => s.tenantId), [ids.clinic])
  // Una sesión que nadie activó se ignora.
  assert.equal((await receiveSignedWaha(waha, ...event(sessionNameFor(ids.other), 'w2'))).length, 0)

  const store = createWahaStore(waha)
  const access = await store.authorize(ids.clinic, sessionNameFor(ids.clinic))
  assert.equal(access, null, 'sin módulo ni licencia del agente de atención el bot no responde con IA')
})

test('la empresa de BVA usa el bot sin licencia ni cupo', async () => {
  await api('PUT', `/admin/tenants/${ids.bva}/whatsapp`, 'root', { enabled: true, purpose: 'sales' })
  const waha = parseWaha({ secret: 'clave-hmac-de-waha-para-las-pruebas' }, false)!
  const access = await createWahaStore(waha).authorize(ids.bva, sessionNameFor(ids.bva))
  assert.equal(access?.role, WAHA_ROLES.sales)
  assert.deepEqual(access?.allowedTools, ['buscar_catalogo'])
})

test('al desactivar el servicio se desvincula el número', async () => {
  calls.length = 0
  const off = await api('PUT', `/admin/tenants/${ids.clinic}/whatsapp`, 'root', { enabled: false })
  assert.equal(off.body.connection.enabled, false)
  assert.deepEqual(calls, [`remove:${sessionNameFor(ids.clinic)}`])
  assert.equal((await api('PUT', `/admin/tenants/${ids.clinic}/whatsapp`, 'root', { monthlyPrice: -1 })).status, 400)
  assert.equal((await api('PUT', '/admin/tenants/999999/whatsapp', 'root', { enabled: true })).status, 404)
})

test('cliente de WAHA: crea la sesión que falta, valida el QR y lee el teléfono', async () => {
  const seen: string[] = []
  const fake = (async (url: URL, init: RequestInit) => {
    seen.push(`${init.method} ${url.pathname}${url.search}`)
    assert.equal((init.headers as Record<string, string>)['X-Api-Key'], 'clave')
    if (url.pathname === '/api/sessions/bva-1' && init.method === 'GET') return new Response('{}', { status: 404 })
    if (url.pathname === '/api/bva-1/auth/qr') return Response.json({ mimetype: 'image/png', data: 'iVBORw0KGgo=' })
    if (url.pathname === '/api/bva-2/auth/qr') return Response.json({ mimetype: 'text/html', data: '<script>' })
    return Response.json({ name: 'bva-1', status: 'WORKING', me: { id: '50688887777@c.us', pushName: 'Clínica' } })
  }) as unknown as typeof fetch
  const waha = createWahaSessions({ baseUrl: 'http://waha:3000', apiKey: 'clave' }, fake)
  await waha.start('bva-1')
  assert.deepEqual(seen, ['GET /api/sessions/bva-1', 'POST /api/sessions'])
  assert.equal(await waha.qr('bva-1'), 'data:image/png;base64,iVBORw0KGgo=')
  assert.equal(await waha.qr('bva-2'), null, 'solo se acepta una imagen PNG')
  assert.deepEqual(await waha.status('bva-3'), { state: 'WORKING', phone: '+50688887777', name: 'Clínica' })
  assert.equal(phoneOf('50688887777:12@s.whatsapp.net'), '+50688887777')
  assert.equal(phoneOf('grupo@g.us'), null)

  const offline = createWahaSessions({ baseUrl: 'http://waha:3000', apiKey: 'clave' }, (async () => { throw new Error('sin red') }) as unknown as typeof fetch)
  assert.equal((await offline.status('bva-1')).state, 'unreachable')
  await assert.rejects(offline.start('bva-1'), /no responde/)
})
