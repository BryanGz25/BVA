import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { Sequelize } from 'sequelize'

process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS = '4'
process.env.TRUST_PROXY = '1' // así X-Forwarded-For fija la IP de cada prueba
process.env.LOGIN_MAX_FAILS_USER = '3'
process.env.LOGIN_MAX_FAILS_IP = '6'
process.env.RATE_LIMIT_LOGIN = '1000'
process.env.CORS_ORIGIN = 'http://localhost:5173'

const { initModels } = await import('../src/models/index.js')
// Después de fijar las variables: el helper carga la configuración (límites, llaves) al importarse.
const { createEnrolledAdmin, fullAdminLogin } = await import('./support/superAdmin.js')
const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(sequelize)
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')

const ORIGIN = 'http://localhost:5173'
const ADMIN = { email: 'root@bva.cr', password: 'ClaveMuyLarga2026!' }
let server: http.Server
let port = 0

type Reply = { status: number; headers: http.IncomingHttpHeaders; body: any; cookie: string | null; setCookie: string | null; cookies: string[] }

/** Petición real contra el servidor. `cookie` es el par nombre=valor de la sesión. */
function call(
  method: string,
  path: string,
  { body, cookie, ip = '10.9.9.9', origin = ORIGIN, raw, contentType = 'application/json', target = port }: {
    body?: unknown; cookie?: string | null; ip?: string; origin?: string | null; raw?: string; contentType?: string; target?: number
  } = {},
): Promise<Reply> {
  return new Promise((resolve, reject) => {
    const payload = raw ?? (body === undefined ? undefined : JSON.stringify(body))
    const headers: Record<string, string> = { 'x-forwarded-for': ip }
    if (origin) headers.origin = origin
    if (cookie) headers.cookie = cookie
    if (payload !== undefined) {
      headers['content-type'] = contentType
      headers['content-length'] = String(Buffer.byteLength(payload))
    }
    const req = http.request({ host: '127.0.0.1', port: target, method, path: `/api${path}`, headers }, (res) => {
      let text = ''
      res.on('data', (chunk) => (text += chunk))
      res.on('end', () => {
        const setCookie = (res.headers['set-cookie'] ?? []).find((c) => c.startsWith(`${config.session.cookieName}=`)) ?? null
        let parsed: unknown = null
        try { parsed = text ? JSON.parse(text) : null } catch { parsed = text }
        resolve({ status: res.statusCode ?? 0, headers: res.headers, body: parsed, setCookie, cookie: setCookie ? setCookie.split(';')[0] : null, cookies: res.headers['set-cookie'] ?? [] })
      })
    })
    req.on('error', reject)
    if (payload !== undefined) req.write(payload)
    req.end()
  })
}

async function listen(app: ReturnType<typeof createApp>): Promise<[http.Server, number]> {
  const s = app.listen(0, '127.0.0.1')
  await new Promise((r) => s.once('listening', r))
  return [s, (s.address() as AddressInfo).port]
}

before(async () => {
  await sequelize.sync({ force: true })
  await createEnrolledAdmin(m.SuperAdmin, { ...ADMIN, fullName: 'Super Admin' })
  ;[server, port] = await listen(createApp())
})
after(() => { server.close() })

const adminLogin = (ip = '10.1.1.1') => fullAdminLogin(m.SuperAdmin, (path, o) => call('POST', path, o), ADMIN, ip)

/** Ingreso del super administrador; devuelve su cookie. */
async function adminCookie(ip?: string): Promise<string> {
  const res = await adminLogin(ip)
  assert.equal(res.status, 200)
  assert.ok(res.cookie)
  return res.cookie
}

/** Crea una empresa con dueño por la API y devuelve sus datos. */
async function makeTenant(cookie: string, slug: string) {
  const res = await call('POST', '/admin/tenants', {
    cookie,
    body: { slug, name: `Empresa ${slug}`, owner: { email: `dueno@${slug}.cr`, fullName: 'Dueña', password: 'ClaveSegura2026' } },
  })
  assert.equal(res.status, 201, JSON.stringify(res.body))
  return { id: res.body.tenant.id as number, slug, ownerEmail: `dueno@${slug}.cr`, ownerPassword: 'ClaveSegura2026' }
}

const tenantLogin = (t: { slug: string; ownerEmail: string }, password: string, ip: string) =>
  call('POST', '/auth/login', { body: { tenantSlug: t.slug, email: t.ownerEmail, password }, ip })

/* ───────── Cabeceras, CORS y CSRF ───────── */

test('cabeceras de seguridad: sin x-powered-by, CSP estricta y nosniff', async () => {
  const res = await call('GET', '/health')
  assert.equal(res.status, 200)
  assert.equal(res.headers['x-powered-by'], undefined)
  assert.match(String(res.headers['content-security-policy']), /default-src 'none'/)
  assert.equal(res.headers['x-content-type-options'], 'nosniff')
})

test('CORS: solo el origen permitido y con cookies; otro origen no recibe permiso', async () => {
  const ok = await call('GET', '/health', { origin: ORIGIN })
  assert.equal(ok.headers['access-control-allow-origin'], ORIGIN)
  assert.equal(ok.headers['access-control-allow-credentials'], 'true')
  const evil = await call('GET', '/health', { origin: 'https://evil.example' })
  assert.equal(evil.headers['access-control-allow-origin'], undefined)
})

test('CSRF: una petición que cambia datos sin Origin válido o sin JSON se rechaza', async () => {
  assert.equal((await call('POST', '/admin/auth/login', { body: ADMIN, origin: null })).status, 403)
  assert.equal((await call('POST', '/admin/auth/login', { body: ADMIN, origin: 'https://evil.example' })).status, 403)
  const form = await call('POST', '/admin/auth/login', { raw: 'email=a', contentType: 'application/x-www-form-urlencoded' })
  assert.equal(form.status, 415)
})

test('un cuerpo que no es JSON válido responde 400 sin detalles internos', async () => {
  const res = await call('POST', '/admin/auth/login', { raw: '{malo', ip: '10.2.2.2' })
  assert.equal(res.status, 400)
  assert.deepEqual(Object.keys(res.body), ['error'])
})

/* ───────── Sesión y cookie ───────── */

test('el ingreso del super administrador usa una cookie HttpOnly y SameSite=Strict, sin token en el cuerpo', async () => {
  const res = await adminLogin()
  assert.equal(res.status, 200)
  assert.equal(res.body.admin.email, ADMIN.email)
  assert.equal(JSON.stringify(res.body).includes('passwordHash'), false)
  assert.equal(JSON.stringify(res.body).includes('eyJ'), false) // ningún JWT en el cuerpo
  const cookie = res.setCookie!.toLowerCase()
  assert.match(cookie, /httponly/)
  assert.match(cookie, /samesite=strict/)
  assert.match(cookie, /path=\//)
})

test('la cookie caduca a los 5 minutos de inactividad, igual que el token', async () => {
  const res = await adminLogin()
  const expires = new Date(/expires=([^;]+)/i.exec(res.setCookie!)![1]).getTime()
  const expected = Date.now() + config.session.idleMs
  assert.ok(Math.abs(expires - expected) < 5000, 'la cookie debe vencer en ~5 minutos')
  assert.ok(config.session.idleMs <= 5 * 60_000)
  const token = res.cookie!.split('=')[1]
  const exp = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).exp * 1000
  assert.ok(Math.abs(exp - expires) < 1500, 'token y cookie vencen a la vez')
})

test('cada petición renueva la cookie; tras 5 minutos sin actividad la sesión muere', async () => {
  const cookie = await adminCookie()
  const alive = await call('GET', '/admin/auth/me', { cookie })
  assert.equal(alive.status, 200)
  assert.ok(alive.setCookie, 'la cookie se renueva')

  const session = await m.Session.findOne({ where: { revokedAt: null }, order: [['createdAt', 'DESC']] })
  await session!.update({ lastActivityAt: new Date(Date.now() - 6 * 60_000) })
  const dead = await call('GET', '/admin/auth/me', { cookie })
  assert.equal(dead.status, 401)
  assert.match(dead.setCookie ?? '', /expires=Thu, 01 Jan 1970/i) // la cookie se borra
  await session!.reload()
  assert.equal(session!.revokedReason, 'expired')
})

test('cerrar sesión revoca la sesión en el servidor: la cookie vieja ya no sirve', async () => {
  const cookie = await adminCookie()
  assert.equal((await call('POST', '/admin/auth/logout', { cookie })).status, 204)
  assert.equal((await call('GET', '/admin/auth/me', { cookie })).status, 401)
})

test('un token manipulado, de otro firmante o sin sesión en el servidor se rechaza', async () => {
  const cookie = await adminCookie()
  const [name, token] = cookie.split('=')
  assert.equal((await call('GET', '/admin/auth/me', { cookie: `${name}=${token}x` })).status, 401)
  const jwt = (await import('jsonwebtoken')).default
  const forged = jwt.sign({ sid: 'inventado', typ: 'super_admin', tid: '0', role: 'super_admin' }, 'otra-clave-distinta-de-32-caracteres!!', {
    algorithm: 'HS256', subject: '1', issuer: config.jwt.issuer, audience: config.jwt.audience, expiresIn: 60,
  })
  assert.equal((await call('GET', '/admin/auth/me', { cookie: `${name}=${forged}` })).status, 401)
  const none = jwt.sign({ sid: 'x', typ: 'super_admin' }, '', { algorithm: 'none' as never })
  assert.equal((await call('GET', '/admin/auth/me', { cookie: `${name}=${none}` })).status, 401)
})

/* ───────── Control de acceso ───────── */

test('el área de administración exige sesión de super administrador (una empresa recibe 403)', async () => {
  assert.equal((await call('GET', '/admin/dashboard')).status, 401)
  const admin = await adminCookie()
  const t = await makeTenant(admin, 'acceso')
  const user = await tenantLogin(t, t.ownerPassword, '10.3.3.3')
  assert.equal(user.status, 200)
  assert.equal((await call('GET', '/admin/dashboard', { cookie: user.cookie })).status, 403)
  assert.equal((await call('GET', '/admin/tenants', { cookie: user.cookie })).status, 403)
  // y el super administrador no pasa por las rutas de una empresa
  assert.equal((await call('POST', '/users', { cookie: admin, body: {} })).status, 403)
})

test('los ids de ruta no numéricos se rechazan antes de tocar la base', async () => {
  const admin = await adminCookie()
  assert.equal((await call('GET', '/admin/tenants/abc', { cookie: admin })).status, 400)
  assert.equal((await call('GET', "/admin/tenants/1'%20OR%20'1'='1", { cookie: admin })).status, 400)
  assert.equal((await call('GET', '/admin/tenants/999999', { cookie: admin })).status, 404)
})

/* ───────── Bloqueos ───────── */

test('varios fallos bloquean la cuenta; solo el super administrador la desbloquea', async () => {
  const admin = await adminCookie()
  const t = await makeTenant(admin, 'bloqueo')
  const ip = '10.4.4.4'
  const user = await tenantLogin(t, t.ownerPassword, ip)
  assert.equal(user.status, 200)
  const open = user.cookie!

  for (let i = 0; i < 3; i++) assert.equal((await tenantLogin(t, 'mala-clave-1', ip)).status, 401)
  // Bloqueada: ni la clave correcta entra, y el mensaje no cambia (no revela el bloqueo).
  const blocked = await tenantLogin(t, t.ownerPassword, '10.4.4.5')
  assert.equal(blocked.status, 401)
  assert.equal(blocked.body.error, (await tenantLogin(t, 'mala-clave-1', '10.4.4.6')).body.error)
  // Sus sesiones abiertas se cerraron.
  assert.equal((await call('GET', '/auth/me', { cookie: open })).status, 401)

  const list = await call('GET', '/admin/security/blocks', { cookie: admin })
  const block = list.body.items.find((b: any) => b.kind === 'user' && b.label === t.ownerEmail)
  assert.ok(block, 'aparece el bloqueo de la cuenta')
  // Una cuenta de empresa no puede liberar nada.
  assert.equal((await call('DELETE', `/admin/security/blocks/${block.id}`, { cookie: (await tenantLogin(t, t.ownerPassword, '10.4.4.7')).cookie })).status, 401)

  assert.equal((await call('DELETE', `/admin/security/blocks/${block.id}`, { cookie: admin })).status, 200)
  assert.equal((await tenantLogin(t, t.ownerPassword, '10.4.4.8')).status, 200)
  const actions = (await call('GET', '/admin/audit-logs?action=security.', { cookie: admin })).body.items.map((a: any) => a.action)
  assert.ok(actions.includes('security.block.user') && actions.includes('security.unblock.user'))
})

test('muchos fallos desde una IP la bloquean para todos; el super administrador con sesión la libera', async () => {
  const admin = await adminCookie('10.5.5.1')
  const ip = '10.5.5.5'
  for (let i = 0; i < 6; i++) {
    await call('POST', '/auth/login', { body: { tenantSlug: 'nadie', email: `x${i}@x.cr`, password: 'abc12345' }, ip })
  }
  assert.equal((await call('GET', '/health', { ip })).status, 403)
  assert.equal((await call('POST', '/auth/login', { body: { tenantSlug: 'a', email: 'a@a.cr', password: 'x' }, ip })).status, 403)
  // Con una sesión de super administrador abierta se puede operar aunque la IP esté bloqueada.
  const blocks = await call('GET', '/admin/security/blocks', { cookie: admin, ip })
  assert.equal(blocks.status, 200)
  const block = blocks.body.items.find((b: any) => b.kind === 'ip' && b.ip === ip)
  assert.ok(block)
  assert.equal((await call('DELETE', `/admin/security/blocks/${block.id}`, { cookie: admin, ip })).status, 200)
  assert.equal((await call('GET', '/health', { ip })).status, 200)
})

test('el super administrador también se bloquea por intentos y la respuesta es la misma', async () => {
  const bad = (i: number) => call('POST', '/admin/auth/login', { body: { email: ADMIN.email, password: 'incorrecta-1234' }, ip: `10.6.6.${i}` })
  const first = await bad(1)
  assert.equal(first.status, 401)
  await bad(2); await bad(3)
  const afterBlock = await call('POST', '/admin/auth/login', { body: ADMIN, ip: '10.6.6.9' })
  assert.equal(afterBlock.status, 401)
  // salida de emergencia del servidor: libera la cuenta bloqueada
  const blocks = await m.SecurityBlock.findAll({ where: { kind: 'user', subjectKind: 'super_admin', releasedAt: null } })
  for (const b of blocks) await m.SecurityBlock.release(b.id, 0)
  assert.equal((await call('POST', '/admin/auth/login', { body: ADMIN, ip: '10.6.6.10' })).status, 200)
})

test('límite de peticiones: pasado el máximo responde 429', async () => {
  const [limited, limitedPort] = await listen(createApp({ rateLimits: { global: 3 } }))
  try {
    const statuses: number[] = []
    for (let i = 0; i < 5; i++) statuses.push((await call('GET', '/health', { ip: '10.7.7.7', target: limitedPort })).status)
    assert.deepEqual(statuses, [200, 200, 200, 429, 429])
  } finally {
    limited.close()
  }
})

/* ───────── Módulos, campañas, solicitudes, agentes ───────── */

test('módulos por checks: nacen apagados, se activan por empresa y la empresa solo ve los suyos', async () => {
  const admin = await adminCookie()
  const a = await makeTenant(admin, 'empresa-a')
  const b = await makeTenant(admin, 'empresa-b')
  assert.deepEqual((await call('GET', `/admin/tenants/${a.id}`, { cookie: admin })).body.modules, [])

  const set = await call('PUT', `/admin/tenants/${a.id}/modules`, { cookie: admin, body: { modules: { crm: true, campaigns: true, tourism: false } } })
  assert.deepEqual(set.body.modules, ['campaigns', 'crm'])
  assert.equal((await call('PUT', `/admin/tenants/${a.id}/modules`, { cookie: admin, body: { modules: { inventado: true } } })).status, 400)
  assert.equal((await call('PUT', `/admin/tenants/${a.id}/modules`, { cookie: admin, body: { modules: { crm: 'si' } } })).status, 400)

  const ua = await tenantLogin(a, a.ownerPassword, '10.8.8.1')
  const ub = await tenantLogin(b, b.ownerPassword, '10.8.8.2')
  assert.deepEqual((await call('GET', '/tenant/modules', { cookie: ua.cookie })).body.modules, ['campaigns', 'crm'])
  assert.deepEqual((await call('GET', '/tenant/modules', { cookie: ub.cookie })).body.modules, [])
  const log = (await call('GET', `/admin/audit-logs?action=tenant.modules&tenantId=${a.id}`, { cookie: admin })).body.items[0]
  assert.deepEqual(log.metadata.after, ['campaigns', 'crm'])
})

test('campañas: se validan, se ven en la página del cliente solo con el módulo y dentro de sus fechas', async () => {
  const admin = await adminCookie()
  const t = await makeTenant(admin, 'promos')
  const day = 86_400_000
  const campaign = (extra: object = {}) => ({
    kind: 'promotion', title: '20% en servicios', discountPercent: 20, tenantId: t.id,
    startsAt: new Date(Date.now() - day).toISOString(), endsAt: new Date(Date.now() + day).toISOString(), status: 'active', ...extra,
  })

  assert.equal((await call('POST', '/admin/campaigns', { cookie: admin, body: campaign({ ctaUrl: 'javascript:alert(1)' }) })).status, 400)
  assert.equal((await call('POST', '/admin/campaigns', { cookie: admin, body: campaign({ imageUrl: 'http://x.cr/a.png' }) })).status, 400) // imagen solo https
  assert.equal((await call('POST', '/admin/campaigns', { cookie: admin, body: campaign({ endsAt: new Date(Date.now() - 2 * day).toISOString() }) })).status, 400)
  assert.equal((await call('POST', '/admin/campaigns', { cookie: admin, body: campaign({ discountPercent: 500 }) })).status, 400)

  const created = await call('POST', '/admin/campaigns', { cookie: admin, body: campaign({ createdBy: 999, id: 77, ctaUrl: 'https://wa.me/50688888888', ctaLabel: 'Reservar' }) })
  assert.equal(created.status, 201, JSON.stringify(created.body))
  assert.notEqual(created.body.campaign.createdBy, 999) // asignación masiva ignorada
  assert.notEqual(created.body.campaign.id, 77)
  await call('POST', '/admin/campaigns', { cookie: admin, body: campaign({ tenantId: null, title: 'Para todas', status: 'draft' }) })

  assert.deepEqual((await call('GET', `/tenants/${t.slug}/site`)).body.promotions, []) // módulo apagado
  await call('PUT', `/admin/tenants/${t.id}/modules`, { cookie: admin, body: { modules: { campaigns: true } } })
  const site = (await call('GET', `/tenants/${t.slug}/site`)).body
  assert.deepEqual(site.promotions.map((p: any) => p.title), ['20% en servicios']) // el borrador no sale
  assert.equal(site.modules.includes('campaigns'), true)
  assert.equal(typeof site.industry, 'string') // la página elige su plantilla por rubro
  assert.equal(JSON.stringify(site).includes('email'), false) // la ruta pública no expone datos privados

  await call('PATCH', `/admin/campaigns/${created.body.campaign.id}`, { cookie: admin, body: { endsAt: new Date(Date.now() - 1000).toISOString(), startsAt: new Date(Date.now() - day).toISOString() } })
  assert.deepEqual((await call('GET', `/tenants/${t.slug}/site`)).body.promotions, []) // venció
})

test('solicitudes: el formulario público alimenta el CRM y el super administrador las gestiona', async () => {
  const admin = await adminCookie()
  const body = { name: 'Ana Rojas', email: 'ANA@correo.cr', message: 'Quiero una página modular', offering: 'modular', consent: true }
  assert.equal((await call('POST', '/requests', { body: { ...body, consent: false }, ip: '10.9.1.1' })).status, 400)
  assert.equal((await call('POST', '/requests', { body: { ...body, email: 'no-es-correo' }, ip: '10.9.1.1' })).status, 400)
  const bot = await call('POST', '/requests', { body: { ...body, website: 'http://spam' }, ip: '10.9.1.1' })
  assert.equal(bot.status, 202)
  assert.equal((await call('POST', '/requests', { body, ip: '10.9.1.1' })).status, 201)

  const list = (await call('GET', '/admin/requests?status=new&q=ana', { cookie: admin })).body
  assert.equal(list.items.length, 1) // el del bot no se guardó
  const id = list.items[0].id
  assert.equal(list.items[0].email, 'ana@correo.cr')

  const me = (await call('GET', '/admin/auth/me', { cookie: admin })).body.admin
  const upd = await call('PATCH', `/admin/requests/${id}`, { cookie: admin, body: { status: 'in_progress', assignedTo: me.id } })
  assert.equal(upd.body.request.status, 'in_progress')
  assert.equal((await call('PATCH', `/admin/requests/${id}`, { cookie: admin, body: { status: 'borrar' } })).status, 400)
  assert.equal((await call('POST', `/admin/requests/${id}/notes`, { cookie: admin, body: { body: 'Llamar el lunes' } })).status, 201)
  const detail = (await call('GET', `/admin/requests/${id}`, { cookie: admin })).body
  assert.equal(detail.notes.length, 1)
})

test('solicitudes: lo que le piden a una empresa desde su página no lo ve BVA', async () => {
  const admin = await adminCookie()
  const t = await makeTenant(admin, 'confidencial')
  const body = { name: 'Marta Solís', email: 'marta@correo.cr', message: 'Cita para el lunes', consent: true, tenantSlug: t.slug }
  assert.equal((await call('POST', '/requests', { body, ip: '10.9.3.1' })).status, 201)
  const list = (await call('GET', '/admin/requests?q=marta', { cookie: admin })).body
  assert.equal(list.items.length, 0)
  // Ni filtrando por la empresa ni abriéndola por id.
  const filtered = (await call('GET', `/admin/requests?tenantId=${t.id}`, { cookie: admin })).body.items as Array<{ tenantId: unknown }>
  assert.ok(filtered.every((i) => i.tenantId === null))
  const owner = (await tenantLogin(t, t.ownerPassword, '10.9.3.2')).cookie
  const own = (await call('GET', '/tenant/requests', { cookie: owner })).body.items as Array<{ id: number; email: string }>
  assert.equal(own[0]?.email, 'marta@correo.cr')
  assert.equal((await call('GET', `/admin/requests/${own[0].id}`, { cookie: admin })).status, 404)
})

test('seguimiento: la compra exige términos, entrega un código y solo se consulta con código y correo', async () => {
  const admin = await adminCookie()
  const body = { name: 'Luis Mora', email: 'luis@correo.cr', message: 'Plan modular: citas e inventario', offering: 'modular', consent: true, intent: 'purchase', privacyVersion: '2026-11-30', termsVersion: '2026-12-10' }
  assert.equal((await call('POST', '/requests', { body, ip: '10.9.2.1' })).status, 400) // sin aceptar términos
  assert.equal((await call('POST', '/requests', { body: { ...body, termsAccepted: true, termsVersion: 'v1 <script>' }, ip: '10.9.2.1' })).status, 400)
  const created = await call('POST', '/requests', { body: { ...body, termsAccepted: true }, ip: '10.9.2.1' })
  assert.equal(created.status, 201)
  const code: string = created.body.trackingCode
  assert.match(code, /^BVA-\d+-[A-Z2-9]{8}$/)

  const track = (b: unknown) => call('POST', '/requests/track', { body: b, ip: '10.9.2.2' })
  const ok = await track({ code: code.toLowerCase(), email: ' LUIS@correo.cr ' })
  assert.equal(ok.status, 200)
  assert.equal(ok.body.status, 'new')
  assert.equal(ok.body.type, 'purchase')
  assert.equal(ok.headers['cache-control'], 'no-store')
  assert.equal(JSON.stringify(ok.body).includes('Luis'), false) // no devuelve datos personales

  // Correo ajeno, firma alterada o id de otra solicitud: misma respuesta.
  assert.equal((await track({ code, email: 'otra@correo.cr' })).status, 404)
  const id = code.split('-')[1]
  assert.equal((await track({ code: `BVA-${id}-AAAAAAAA`, email: 'luis@correo.cr' })).status, 404)
  assert.equal((await track({ code: `BVA-${Number(id) - 1}-${code.split('-')[2]}`, email: 'luis@correo.cr' })).status, 404)
  assert.equal((await track({ code: 42, email: 'luis@correo.cr' })).status, 404)

  // Cuando BVA avanza la solicitud, la persona lo ve.
  await call('PATCH', `/admin/requests/${id}`, { cookie: admin, body: { status: 'in_progress' } })
  assert.equal((await track({ code, email: 'luis@correo.cr' })).body.status, 'in_progress')

  // Conversación: la persona escribe con su código y correo, BVA responde y ella lo ve.
  const write = (b: unknown) => call('POST', '/requests/track/messages', { body: b, ip: '10.9.2.3' })
  assert.equal((await write({ code, email: 'otra@correo.cr', body: 'Hola' })).status, 404)
  assert.equal((await write({ code, email: 'luis@correo.cr', body: '' })).status, 400)
  const sent = await write({ code, email: 'luis@correo.cr', body: '¿Pueden llamarme el lunes?' })
  assert.equal(sent.status, 201)
  assert.equal(sent.body.messages.at(-1).sender, 'client')
  const reply = await call('POST', `/admin/requests/${id}/messages`, { cookie: admin, body: { body: 'Claro, le llamamos a las 10.' } })
  assert.equal(reply.status, 201)
  await call('POST', `/admin/requests/${id}/notes`, { cookie: admin, body: { body: 'Nota interna secreta' } })
  const thread = await track({ code, email: 'luis@correo.cr' })
  assert.deepEqual(thread.body.messages.map((m: any) => m.sender), ['client', 'bva'])
  assert.equal(JSON.stringify(thread.body).includes('Nota interna secreta'), false) // las notas internas no salen
  assert.equal('authorId' in thread.body.messages[1], false)
  const detail = await call('GET', `/admin/requests/${id}`, { cookie: admin })
  assert.equal(detail.body.messages.length, 2)
  assert.equal(detail.body.trackingCode, code)

  // Cerrada, ya no recibe mensajes.
  await call('PATCH', `/admin/requests/${id}`, { cookie: admin, body: { status: 'closed' } })
  assert.equal((await write({ code, email: 'luis@correo.cr', body: 'Otra cosa' })).status, 409)

  const logs = (await call('GET', '/admin/audit-logs?action=request.create', { cookie: admin })).body.items as any[]
  const entry = logs.find((l) => l.entityId === id)
  assert.equal(entry?.metadata?.termsVersion, '2026-12-10')
})

test('panel de empresa: ve solo lo suyo, el visor no ve datos de clientes y crear usuarios queda en bitácora', async () => {
  const admin = await adminCookie()
  const a = await makeTenant(admin, 'panel-a')
  const b = await makeTenant(admin, 'panel-b')
  const ownerA = (await tenantLogin(a, a.ownerPassword, '10.7.1.1')).cookie
  const ownerB = (await tenantLogin(b, b.ownerPassword, '10.7.1.2')).cookie
  assert.ok(ownerA && ownerB)

  await call('POST', '/requests', { body: { name: 'Cliente A', email: 'c@a.cr', message: 'Hola empresa A', consent: true, tenantSlug: a.slug }, ip: '10.7.1.9' })
  const mine = await call('GET', '/tenant', { cookie: ownerA })
  assert.equal(mine.body.tenant.slug, a.slug)
  const reqA = (await call('GET', '/tenant/requests', { cookie: ownerA })).body
  const reqB = (await call('GET', '/tenant/requests', { cookie: ownerB })).body
  assert.equal(reqA.items.length, 1)
  assert.equal(reqB.items.length, 0) // la empresa B no ve las solicitudes de A
  assert.match(reqA.items[0].code, /^BVA-\d+-/)

  const viewer = { email: 'visor@panel-a.cr', password: 'ClaveDelVisor2026', fullName: 'Visor', role: 'viewer' }
  assert.equal((await call('POST', '/users', { cookie: ownerA, body: viewer })).status, 201)
  const viewerCookie = (await call('POST', '/auth/login', { body: { tenantSlug: a.slug, email: viewer.email, password: viewer.password }, ip: '10.7.1.3' })).cookie
  assert.equal((await call('GET', '/tenant/requests', { cookie: viewerCookie })).status, 403)
  const viewerUsers = await call('GET', '/users', { cookie: viewerCookie }) // el auditor ve el equipo, sin último ingreso
  assert.equal(viewerUsers.status, 200)
  assert.ok(viewerUsers.body.items.every((u: any) => u.lastLoginAt === null))
  const users = (await call('GET', '/users', { cookie: ownerA })).body.items as any[]
  assert.equal(users.length, 2)
  assert.equal(JSON.stringify(users).includes('passwordHash'), false)

  const logs = (await call('GET', '/admin/audit-logs?action=user.create', { cookie: admin })).body.items as any[]
  assert.ok(logs.some((l) => l.metadata?.role === 'viewer'))
})

test('baja de cuenta: confirma contraseña, el único dueño no puede y el super administrador anonimiza', async () => {
  const admin = await adminCookie()
  const t = await makeTenant(admin, 'baja-c')
  const owner = (await tenantLogin(t, t.ownerPassword, '10.7.2.1')).cookie
  assert.equal((await call('POST', '/account/deletion-requests', { cookie: owner, body: { password: t.ownerPassword }, ip: '10.7.2.1' })).status, 409)

  const agent = { email: 'agente@baja-c.cr', password: 'ClaveDelAgente2026', fullName: 'Agente Uno', role: 'agent' }
  await call('POST', '/users', { cookie: owner, body: agent })
  const agentCookie = (await call('POST', '/auth/login', { body: { tenantSlug: t.slug, email: agent.email, password: agent.password }, ip: '10.7.2.2' })).cookie
  assert.equal((await call('POST', '/account/deletion-requests', { cookie: agentCookie, body: { password: 'otra-clave-mala' }, ip: '10.7.2.2' })).status, 403)
  const made = await call('POST', '/account/deletion-requests', { cookie: agentCookie, body: { password: agent.password, reason: 'Ya no trabajo aquí' }, ip: '10.7.2.2' })
  assert.equal(made.status, 201)
  assert.equal((await call('POST', '/account/deletion-requests', { cookie: agentCookie, body: { password: agent.password }, ip: '10.7.2.2' })).status, 409)

  const pending = (await call('GET', '/admin/deletion-requests?status=pending', { cookie: admin })).body.items as any[]
  const id = pending.find((p) => p.id === made.body.request.id)?.id
  assert.ok(id)
  const { userId, tenantId } = (await m.DeletionRequest.findByPk(id))!
  const bajaAgent = await m.Agent.create({ code: 'bajac', name: 'Baja C' })
  const run = await m.AgentRun.create({ tenantId, agentId: bajaAgent.id, userId, trigger: 'user', inputSummary: 'Cliente Ana Pérez 8888-0000', result: 'ok', output: { total: 3 }, steps: 1, promptTokens: 1, completionTokens: 1, durationMs: 1 })
  const done = await call('PATCH', `/admin/deletion-requests/${id}`, { cookie: admin, body: { status: 'completed' } })
  assert.equal(done.status, 200)
  assert.ok((done.body.retained as string[]).some((r) => r.includes('WhatsApp')))
  // Datos personales borrados: motivo, IP de sesiones e intentos, correo del intento y entrada del agente.
  assert.equal((await m.DeletionRequest.findByPk(id))!.reason, null)
  const sessions = await m.Session.findAll({ where: { kind: 'user', subjectId: userId } })
  assert.ok(sessions.length > 0 && sessions.every((s) => s.ip === '0.0.0.0' && s.userAgent === null))
  const attempts = await m.LoginAttempt.findAll({ where: { kind: 'user', subjectId: userId } })
  assert.ok(attempts.length > 0 && attempts.every((a) => !a.identifier.includes('@') && a.ip === '0.0.0.0'))
  await run.reload()
  assert.equal(run.inputSummary.includes('Ana'), false)
  assert.deepEqual(run.output, { total: 3 })
  assert.equal((await call('PATCH', `/admin/deletion-requests/${id}`, { cookie: admin, body: { status: 'rejected' } })).status, 409)
  assert.equal((await call('GET', '/auth/me', { cookie: agentCookie })).status, 401) // sesiones cerradas
  const relogin = await call('POST', '/auth/login', { body: { tenantSlug: t.slug, email: agent.email, password: agent.password }, ip: '10.7.2.3' })
  assert.equal(relogin.status, 401)
  const users = (await call('GET', '/users', { cookie: owner })).body.items as any[]
  assert.ok(users.some((u) => u.email.startsWith('eliminado-') && u.status === 'disabled'))
})

test('IP bloqueada: el login del super administrador no se salta con mayúsculas ni barra final', async () => {
  const admin = await adminCookie()
  const block = await call('POST', '/admin/security/blocks', { cookie: admin, body: { kind: 'ip', ip: '10.66.6.6', reason: 'prueba' } })
  assert.equal(block.status, 201)
  for (const path of ['/admin/auth/login', '/admin/AUTH/login', '/admin/auth/login/']) {
    const res = await call('POST', path, { body: ADMIN, ip: '10.66.6.6' })
    assert.equal(res.status, 403, path)
  }
})

test('agentes de IA: sin claves, webhook solo https, referencia de credencial acotada', async () => {
  const admin = await adminCookie()
  const agent = { name: 'Asistente de reservas', provider: 'n8n', systemPrompt: 'Responde con los horarios reales.', webhookUrl: 'https://n8n.bva.cr/webhook/abc', credentialRef: 'n8n_token_1' }
  assert.equal((await call('POST', '/admin/ai-agents', { cookie: admin, body: { ...agent, webhookUrl: 'http://n8n.bva.cr/x' } })).status, 400)
  assert.equal((await call('POST', '/admin/ai-agents', { cookie: admin, body: { ...agent, credentialRef: 'sk-abc def!' } })).status, 400)
  assert.equal((await call('POST', '/admin/ai-agents', { cookie: admin, body: { ...agent, provider: 'otro' } })).status, 400)
  const created = await call('POST', '/admin/ai-agents', { cookie: admin, body: agent })
  assert.equal(created.status, 201)
  const list = await call('GET', '/admin/ai-agents', { cookie: admin })
  assert.equal(list.body.items[0].systemPrompt, undefined) // el listado no trae las instrucciones
  assert.equal((await call('PATCH', `/admin/ai-agents/${created.body.agent.id}`, { cookie: admin, body: { status: 'active' } })).body.agent.status, 'active')
})

/* ───────── Empresas suspendidas, bitácora y dashboard ───────── */

test('suspender una empresa cierra las sesiones de sus usuarios al instante', async () => {
  const admin = await adminCookie()
  const t = await makeTenant(admin, 'suspendida')
  const user = await tenantLogin(t, t.ownerPassword, '10.9.2.1')
  assert.equal((await call('GET', '/auth/me', { cookie: user.cookie })).status, 200)
  assert.equal((await call('PATCH', `/admin/tenants/${t.id}`, { cookie: admin, body: { status: 'suspended' } })).status, 200)
  assert.equal((await call('GET', '/auth/me', { cookie: user.cookie })).status, 401)
  assert.equal((await tenantLogin(t, t.ownerPassword, '10.9.2.2')).status, 401)
})

test('la bitácora registra ingresos y cambios, no guarda secretos y no se puede alterar', async () => {
  const admin = await adminCookie()
  const t = await makeTenant(admin, 'bitacora')
  await call('PATCH', `/admin/tenants/${t.id}`, { cookie: admin, body: { name: 'Nombre nuevo', primaryColor: '#14B8A6' } })
  const logs = (await call('GET', `/admin/audit-logs?tenantId=${t.id}`, { cookie: admin })).body.items
  const update = logs.find((l: any) => l.action === 'tenant.update')
  assert.equal(update.actorKind, 'super_admin')
  assert.equal(update.tenantName, 'Nombre nuevo') // la pantalla muestra el nombre, no el número
  assert.equal(update.actorLabel, ADMIN.email)
  assert.equal(update.metadata.before.name, `Empresa ${t.slug}`)
  assert.equal(update.metadata.changes.name, 'Nombre nuevo')
  const create = logs.find((l: any) => l.action === 'tenant.create')
  assert.equal(JSON.stringify(create).includes('ClaveSegura2026'), false)

  const row = await m.AuditLog.findOne()
  await assert.rejects(row!.update({ action: 'otra' }), /no se puede modificar/)
  await assert.rejects(row!.destroy(), /no se puede borrar/)
  await assert.rejects(m.AuditLog.destroy({ where: {} }), /no se puede borrar/)

  const logins = (await call('GET', '/admin/logins?success=false', { cookie: admin })).body
  assert.ok(logins.total > 0 && logins.items.every((l: any) => l.success === false))
  const sessions = (await call('GET', '/admin/security/sessions', { cookie: admin })).body.items
  assert.ok(sessions.some((s: any) => s.kind === 'super_admin' && s.email === ADMIN.email)) // la lista dice quién es
  const dash = (await call('GET', '/admin/dashboard', { cookie: admin })).body
  assert.ok(dash.tenants.total >= 1 && dash.recentActivity.length > 0 && 'failedLogins24h' in dash.security)
})

test('ninguna respuesta de la API incluye hashes de contraseña', async () => {
  const admin = await adminCookie()
  for (const path of ['/admin/tenants', '/admin/audit-logs', '/admin/logins', '/admin/dashboard', '/admin/security/sessions']) {
    const res = await call('GET', path, { cookie: admin })
    assert.equal(res.status, 200, path)
    assert.equal(/\$2[aby]\$/.test(JSON.stringify(res.body)), false, path)
  }
})
