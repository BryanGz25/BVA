import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import { createServer, type Server } from 'node:http'
import { Sequelize } from 'sequelize'

process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS = '4'
process.env.TRUST_PROXY = '1'
process.env.RATE_LIMIT_LOGIN = '1000'
process.env.RATE_LIMIT_PUBLIC_FORM = '1000'
process.env.CORS_ORIGIN = 'http://localhost:5173'
process.env.AGENTS_LLM_API_KEY = ''
process.env.MAIL_LOG = 'off'
delete process.env.SMTP_HOST

// n8n simulado: guarda los avisos que manda la API.
const events: { event: string; data: Record<string, unknown> }[] = []
const n8n = createServer((req, res) => {
  let raw = ''
  req.on('data', (chunk) => (raw += chunk))
  req.on('end', () => {
    events.push(JSON.parse(raw))
    res.end('ok')
  })
}).listen(0, '127.0.0.1')
await new Promise((resolve) => n8n.once('listening', resolve))
process.env.N8N_WEBHOOK_URL = `http://127.0.0.1:${(n8n.address() as AddressInfo).port}/hook`
process.env.N8N_WEBHOOK_SECRET = 'secreto-n8n-de-prueba-123456789'

/** Espera (poco) el aviso no bloqueante a n8n. */
async function eventNamed(name: string) {
  for (let i = 0; i < 100; i++) {
    const found = events.find((item) => item.event === name)
    if (found) return found.data
    await new Promise((resolve) => setTimeout(resolve, 20))
  }
  return assert.fail(`no llegó el aviso ${name}`)
}

const { initModels } = await import('../src/models/index.js')
const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(sequelize)
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')
const { devOutbox } = await import('../src/services/mailer.js')
const { syncAgentCatalog } = await import('../src/services/agentService.js')
const { generateAgentToken } = await import('../src/utils/agentToken.js')
const { createEnrolledAdmin, fullAdminLogin } = await import('./support/superAdmin.js')

const ORIGIN = 'http://localhost:5173'
const ADMIN = { email: 'root@bva.cr', password: 'ClaveMuyLarga2026!' }
const LEGAL = { termsVersion: '2026-12-10', privacyVersion: '2026-11-30' }
let server: Server
let baseUrl = ''
let ipSeq = 1

type Reply = { status: number; body: any; cookie: string | null; cookies: string[] }

/** Petición real; guarda la cookie de sesión que devuelva el servidor. Cada llamada usa otra IP. */
async function call(method: string, path: string, { body, cookie }: { body?: unknown; cookie?: string | null } = {}): Promise<Reply & { cookies: string[] }> {
  const headers: Record<string, string> = { origin: ORIGIN, 'x-forwarded-for': `10.50.${Math.floor(ipSeq / 250)}.${ipSeq++ % 250}` }
  if (cookie) headers.cookie = cookie
  if (body !== undefined) headers['content-type'] = 'application/json'
  const res = await fetch(`${baseUrl}/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  const text = await res.text()
  const setCookie = res.headers.getSetCookie().find((c) => c.startsWith(`${config.session.cookieName}=`) && !c.includes('Max-Age=0'))
  return { status: res.status, body: text ? JSON.parse(text) : null, cookie: setCookie ? setCookie.split(';')[0] : null, cookies: res.headers.getSetCookie() }
}

const login = async (tenantSlug: string, email: string, password: string) => {
  const res = await call('POST', '/auth/login', { body: { tenantSlug, email, password } })
  assert.equal(res.status, 200, JSON.stringify(res.body))
  return res.cookie!
}

/** Empresa con su dueño creados directo en la base; devuelve la cookie del dueño. */
async function makeTenant(slug: string) {
  const tenant = await m.Tenant.create({ slug, name: `Empresa ${slug}`, status: 'active' })
  const owner = await m.User.createUser({ tenantId: tenant.id, email: `dueno@${slug}.cr`, password: 'ClaveSegura2026', fullName: 'Dueña', role: 'owner' }, { rounds: 4 })
  return { tenant, owner, cookie: await login(slug, owner.email, 'ClaveSegura2026') }
}

async function addUser(owner: string, slug: string, role: string, name: string, area?: string) {
  const email = `${name}@${slug}.cr`
  const res = await call('POST', '/users', { cookie: owner, body: { email, password: 'ClaveDelEquipo2026', fullName: name, role, area } })
  assert.equal(res.status, 201, JSON.stringify(res.body))
  return { id: res.body.user.id as number, email, cookie: await login(slug, email, 'ClaveDelEquipo2026') }
}

const lastTokenFor = (email: string) => {
  const mail = [...devOutbox].reverse().find((item) => item.to === email)
  return mail?.text.match(/token=([A-Za-z0-9_-]{43})/)?.[1] ?? null
}

before(async () => {
  await sequelize.sync({ force: true })
  await syncAgentCatalog()
  await createEnrolledAdmin(m.SuperAdmin, { ...ADMIN, fullName: 'Super Admin' })
  server = createApp().listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})
after(() => {
  server.close()
  n8n.close()
})

/* ───────── Registro público ───────── */

test('registro: exige términos y privacidad, reserva slugs y crea empresa en prueba con dueño y consentimientos', async () => {
  const body = { companyName: 'Panadería Sol', slug: 'panaderia-sol', sector: 'ecommerce', fullName: 'Sofía Mora', email: 'SOFIA@sol.cr', password: 'ClaveSegura2026', termsAccepted: true, privacyAccepted: true, ...LEGAL }
  assert.equal((await call('POST', '/tenants/register', { body: { ...body, privacyAccepted: false } })).status, 400)
  assert.equal((await call('POST', '/tenants/register', { body: { ...body, termsVersion: undefined } })).status, 400)
  assert.equal((await call('POST', '/tenants/register', { body: { ...body, slug: 'bva' } })).status, 409)
  assert.equal((await call('POST', '/tenants/register', { body: { ...body, slug: 'Mal Slug' } })).status, 400)
  assert.equal((await call('POST', '/tenants/register', { body: { ...body, password: 'corta' } })).status, 400)

  const made = await call('POST', '/tenants/register', { body })
  assert.equal(made.status, 201, JSON.stringify(made.body))
  assert.equal(made.body.tenant.status, 'trial')
  assert.equal(made.body.user.role, 'owner')
  assert.equal(made.body.cookie, undefined)
  const days = (new Date(made.body.tenant.trialEndsAt).getTime() - Date.now()) / 86_400_000
  // TRIAL_DAYS = 7 (registrationController).
  assert.ok(days > 5 && days <= 7)
  const tenant = await m.Tenant.findOne({ where: { slug: 'panaderia-sol' } })
  assert.equal(await m.Subscription.count({ where: { tenantId: tenant!.id, status: 'trialing' } }), 1)
  assert.ok(devOutbox.some((mail) => mail.to === 'sofia@sol.cr'))
  const registered = await eventNamed('tenant.registered')
  assert.deepEqual(Object.keys(registered).sort(), ['ownerEmail', 'ownerName', 'sector', 'slug', 'tenantId', 'tenantName', 'trialEndsAt'])
  assert.equal(registered.ownerEmail, 'sofia@sol.cr')

  assert.equal((await call('POST', '/tenants/register', { body: { ...body, email: 'otra@sol.cr' } })).status, 409)

  const owner = await login('panaderia-sol', 'sofia@sol.cr', 'ClaveSegura2026')
  const consents = (await call('GET', '/account/consents', { cookie: owner })).body.items as any[]
  assert.deepEqual(consents.map((c) => c.document).sort(), ['privacy', 'terms'])
  assert.ok(consents.every((c) => c.version === (c.document === 'terms' ? '2026-12-10' : '2026-11-30') && c.accepted === true))
  const logs = await m.AuditLog.count({ where: { action: 'tenant.register' } })
  assert.equal(logs, 1)
})

/* ───────── Recuperar contraseña ───────── */

test('recuperar: misma respuesta exista o no, enlace de un solo uso, cierra sesiones y vence a los 30 minutos', async () => {
  const { owner, cookie } = await makeTenant('recupera')
  const unknown = await call('POST', '/auth/forgot', { body: { tenantSlug: 'recupera', email: 'nadie@recupera.cr' } })
  const otherTenant = await call('POST', '/auth/forgot', { body: { tenantSlug: 'no-existe', email: owner.email } })
  const known = await call('POST', '/auth/forgot', { body: { tenantSlug: 'recupera', email: owner.email.toUpperCase() } })
  assert.equal(unknown.status, 202)
  assert.equal(known.status, 202)
  assert.deepEqual(unknown.body, known.body)
  assert.deepEqual(otherTenant.body, known.body)
  assert.equal(lastTokenFor('nadie@recupera.cr'), null)
  const token = lastTokenFor(owner.email)
  assert.ok(token)

  const stored = await m.PasswordResetToken.findOne({ where: { userId: owner.id } })
  assert.notEqual(stored!.tokenHash, token) // solo se guarda el hash
  assert.equal((await call('POST', '/auth/reset', { body: { token: 'x'.repeat(43), password: 'NuevaClave2026' } })).status, 400)
  assert.equal((await call('POST', '/auth/reset', { body: { token, password: 'corta' } })).status, 400)

  assert.equal((await call('POST', '/auth/reset', { body: { token, password: 'NuevaClave2026' } })).status, 200)
  assert.equal((await call('GET', '/auth/me', { cookie })).status, 401) // la sesión vieja murió
  assert.equal((await call('POST', '/auth/reset', { body: { token, password: 'OtraClave2026' } })).status, 400) // un solo uso
  await login('recupera', owner.email, 'NuevaClave2026')

  // Un enlace vencido no sirve.
  await call('POST', '/auth/forgot', { body: { tenantSlug: 'recupera', email: owner.email } })
  const late = lastTokenFor(owner.email)
  assert.ok(late && late !== token)
  await m.PasswordResetToken.update({ expiresAt: new Date(Date.now() - 1000) }, { where: { userId: owner.id, usedAt: null } })
  assert.equal((await call('POST', '/auth/reset', { body: { token: late, password: 'OtraClave2026' } })).status, 400)
})

/* ───────── Perfil propio ───────── */

test('perfil: editar el nombre y cambiar la contraseña cierra las otras sesiones, no la actual', async () => {
  const { owner, cookie } = await makeTenant('perfil')
  const other = await login('perfil', owner.email, 'ClaveSegura2026')
  const renamed = await call('PATCH', '/auth/me', { cookie, body: { fullName: '  Dueña Renombrada ', role: 'viewer' } })
  assert.equal(renamed.status, 200)
  assert.equal(renamed.body.user.fullName, 'Dueña Renombrada')
  assert.equal(renamed.body.user.role, 'owner') // el rol no se cambia por aquí

  assert.equal((await call('POST', '/auth/password', { cookie, body: { currentPassword: 'mala-clave', newPassword: 'NuevaClave2026' } })).status, 403)
  assert.equal((await call('POST', '/auth/password', { cookie, body: { currentPassword: 'ClaveSegura2026', newPassword: 'corta' } })).status, 400)
  const changed = await call('POST', '/auth/password', { cookie, body: { currentPassword: 'ClaveSegura2026', newPassword: 'NuevaClave2026' } })
  assert.equal(changed.status, 200)
  assert.equal((await call('GET', '/auth/me', { cookie })).status, 200)
  assert.equal((await call('GET', '/auth/me', { cookie: other })).status, 401)
})

/* ───────── Equipo ───────── */

test('equipo: reglas de roles, nadie se cambia a sí mismo y desactivar revoca sesiones y tokens', async () => {
  const { tenant, owner, cookie } = await makeTenant('equipo')
  const admin = await addUser(cookie, 'equipo', 'admin', 'admin')
  const agent = await addUser(cookie, 'equipo', 'agent', 'agente')
  const viewer = await addUser(cookie, 'equipo', 'viewer', 'visor')

  assert.equal((await call('PATCH', `/users/${owner.id}`, { cookie: admin.cookie, body: { fullName: 'Otro' } })).status, 403)
  assert.equal((await call('PATCH', `/users/${agent.id}`, { cookie: admin.cookie, body: { role: 'owner' } })).status, 403)
  assert.equal((await call('PATCH', `/users/${admin.id}`, { cookie: admin.cookie, body: { role: 'owner' } })).status, 403)
  assert.equal((await call('PATCH', `/users/${owner.id}`, { cookie, body: { status: 'disabled' } })).status, 403)
  assert.equal((await call('PATCH', `/users/${agent.id}`, { cookie, body: { role: 'super_admin' } })).status, 400)
  assert.equal((await call('PATCH', `/users/${agent.id}`, { cookie, body: { area: 'finanzas' } })).status, 400)
  assert.equal((await call('PATCH', `/users/${agent.id}`, { cookie: viewer.cookie, body: { fullName: 'X' } })).status, 403)
  assert.equal((await call('PATCH', '/users/999999', { cookie, body: { fullName: 'Nadie' } })).status, 404)

  // El auditor ve el equipo en solo lectura.
  const list = await call('GET', '/users', { cookie: viewer.cookie })
  assert.equal(list.status, 200)
  assert.equal(list.body.items.length, 4)

  // Un dueño nuevo puede bajarse de rol porque queda otro dueño activo.
  const owner2 = await addUser(cookie, 'equipo', 'owner', 'socia')
  const demoted = await call('PATCH', `/users/${owner2.id}`, { cookie, body: { role: 'admin', area: 'ventas' } })
  assert.equal(demoted.status, 200)
  assert.equal(demoted.body.user.area, 'ventas')

  // Pasar a un admin a colaborador revoca los tokens de agente que creó.
  const { token, prefix, tokenHash } = generateAgentToken()
  assert.ok(token)
  const agentToken = await m.AgentToken.create({ tenantId: tenant.id, createdBy: admin.id, name: 'n8n', prefix, tokenHash, scopes: ['facturas'], expiresAt: new Date(Date.now() + 86_400_000) })
  assert.equal((await call('PATCH', `/users/${admin.id}`, { cookie, body: { role: 'agent' } })).status, 200)
  assert.ok((await m.AgentToken.findByPk(agentToken.id))!.revokedAt)

  // Desactivar corta la sesión al instante y no deja volver a entrar.
  const disabled = await call('PATCH', `/users/${agent.id}`, { cookie: owner2.cookie, body: { status: 'disabled' } })
  assert.equal(disabled.status, 200)
  assert.equal((await call('GET', '/auth/me', { cookie: agent.cookie })).status, 401)
  assert.equal((await call('POST', '/auth/login', { body: { tenantSlug: 'equipo', email: agent.email, password: 'ClaveDelEquipo2026' } })).status, 401)
  assert.equal(await m.AuditLog.count({ where: { action: 'user.disable', entityId: String(agent.id) } }), 1)

  // Enviar restablecimiento: solo a usuarios activos y a quien se puede gestionar.
  assert.equal((await call('POST', `/users/${agent.id}/reset-password`, { cookie })).status, 409)
  assert.equal((await call('POST', `/users/${viewer.id}/reset-password`, { cookie })).status, 202)
  assert.ok(lastTokenFor(viewer.email))
  assert.equal((await call('POST', `/users/${owner.id}/reset-password`, { cookie: owner2.cookie })).status, 403)

  // Una cuenta anonimizada por una baja no se reactiva.
  await m.User.update({ email: `eliminado-${agent.id}@anonimo.invalid` }, { where: { id: agent.id } })
  assert.equal((await call('PATCH', `/users/${agent.id}`, { cookie, body: { status: 'active' } })).status, 409)

  // Otra empresa no puede tocar a estos usuarios.
  const outsider = await makeTenant('equipo-ajeno')
  assert.equal((await call('PATCH', `/users/${viewer.id}`, { cookie: outsider.cookie, body: { status: 'disabled' } })).status, 404)
})

/* ───────── Área del colaborador ───────── */

test('área: un colaborador de marketing solo ve y ejecuta agentes de su área', async () => {
  const { cookie } = await makeTenant('areas')
  const general = await addUser(cookie, 'areas', 'agent', 'general')
  const marketer = await addUser(cookie, 'areas', 'agent', 'mercadeo', 'marketing')

  const all = (await call('GET', '/agents', { cookie: general.cookie })).body.agents as any[]
  const mine = (await call('GET', '/agents', { cookie: marketer.cookie })).body.agents as any[]
  assert.ok(all.some((a) => a.area === 'Contabilidad'))
  assert.ok(mine.length > 0 && mine.length < all.length)
  assert.ok(mine.every((a) => a.area === 'Marketing' || a.area === 'Toda la empresa'))

  assert.equal((await call('POST', '/agents/invoices/run', { cookie: marketer.cookie, body: {} })).status, 403)
  const ownerView = (await call('GET', '/agents', { cookie })).body.agents as any[]
  assert.ok(ownerView.length >= all.length) // los demás roles no se filtran por área
})

/* ───────── Consentimientos y bajas ───────── */

test('consentimientos y bajas: el formulario público deja constancia y owner/admin/auditor ven los de su empresa', async () => {
  const { cookie } = await makeTenant('gobierno')
  const viewer = await addUser(cookie, 'gobierno', 'viewer', 'auditor')
  const agent = await addUser(cookie, 'gobierno', 'agent', 'colaborador')

  const sent = await call('POST', '/requests', { body: { name: 'Cliente', email: 'c@gob.cr', message: 'Hola', consent: true, tenantSlug: 'gobierno', termsAccepted: true, ...LEGAL } })
  assert.equal(sent.status, 201)
  const consents = await call('GET', '/tenant/consents', { cookie: viewer.cookie })
  assert.equal(consents.status, 200)
  const docs = (consents.body.items as any[]).filter((c) => c.subjectKind === 'client_request').map((c) => c.document).sort()
  assert.deepEqual(docs, ['privacy', 'terms'])
  assert.equal(JSON.stringify(consents.body).includes('"ip"'), false)
  assert.equal((await call('GET', '/tenant/consents', { cookie: agent.cookie })).status, 403)

  // Baja: el super administrador la resuelve y el usuario recibe el aviso con lo que se conserva.
  const made = await call('POST', '/account/deletion-requests', { cookie: agent.cookie, body: { password: 'ClaveDelEquipo2026' } })
  assert.equal(made.status, 201)
  const adminCookie = (
    await fullAdminLogin(m.SuperAdmin, (path, o) => call('POST', path, { body: o.body, cookie: o.cookie }), ADMIN)
  ).cookie
  const resolved = await call('PATCH', `/admin/deletion-requests/${made.body.request.id}`, { cookie: adminCookie, body: { status: 'completed' } })
  assert.equal(resolved.status, 200)
  assert.ok(resolved.body.retained.length > 0)
  const notice = [...devOutbox].reverse().find((mail) => mail.to === agent.email)
  assert.ok(notice?.text.includes('conservamos'))
  const closed = await eventNamed('deletion.resolved')
  assert.deepEqual(Object.keys(closed).sort(), ['email', 'requestId', 'resolvedAt', 'status', 'tenantId'])
  assert.equal(closed.email, agent.email) // el correo previo a la anonimización

  const list = await call('GET', '/tenant/deletion-requests', { cookie: viewer.cookie })
  assert.equal(list.status, 200)
  assert.equal(list.body.items[0].status, 'completed')
  assert.equal(list.body.items[0].userName, 'Usuario eliminado')
  assert.equal((await call('GET', '/tenant/deletion-requests', { cookie: agent.cookie })).status, 401)
})

/* ───────── Versión de los textos legales ───────── */

test('la constancia guarda la versión vigente: si BVA publicó otra, el formulario viejo debe recargar', async () => {
  const body = { companyName: 'Ferretería Luz', slug: 'ferreteria-luz', sector: 'ecommerce', fullName: 'Luz Mora', email: 'luz@ferre.cr', password: 'ClaveSegura2026', termsAccepted: true, privacyAccepted: true }
  const published = await m.LegalDocument.bulkCreate([
    { document: 'terminos', version: '2026-12-15', title: 'Términos', body: 'Texto nuevo de los términos.' },
    { document: 'privacidad', version: '2026-12-15', title: 'Privacidad', body: 'Texto nuevo de la política.' },
  ])
  try {
    const old = await call('POST', '/tenants/register', { body: { ...body, ...LEGAL } })
    assert.equal(old.status, 409)
    assert.equal(old.body.code, 'legal_outdated')
    const lead = { name: 'Cliente', email: 'c@luz.cr', message: 'Hola', consent: true }
    assert.equal((await call('POST', '/requests', { body: { ...lead, ...LEGAL } })).status, 409)

    const current = { termsVersion: '2026-12-15', privacyVersion: '2026-12-15' }
    assert.equal((await call('POST', '/tenants/register', { body: { ...body, ...current } })).status, 201)
    assert.equal((await call('POST', '/requests', { body: { ...lead, ...current } })).status, 201)
    const tenant = await m.Tenant.findOne({ where: { slug: 'ferreteria-luz' } })
    const owner = await login('ferreteria-luz', 'luz@ferre.cr', 'ClaveSegura2026')
    const consents = (await call('GET', '/account/consents', { cookie: owner })).body.items as any[]
    assert.ok(tenant)
    assert.ok(consents.every((c) => c.version === '2026-12-15'))
  } finally {
    await m.LegalDocument.destroy({ where: { id: published.map((p) => p.id) } })
  }
})

/* ───────── Ingreso solo con correo (sin identificador del negocio) ───────── */

test('ingreso: basta el correo y la contraseña, también para el super administrador', async () => {
  const { owner } = await makeTenant('solo-correo')
  const user = await call('POST', '/auth/login', { body: { email: owner.email, password: 'ClaveSegura2026' } })
  assert.equal(user.status, 200, JSON.stringify(user.body))
  assert.equal(user.body.kind, 'user')
  assert.ok(user.cookie)
  assert.equal((await call('GET', '/auth/me', { cookie: user.cookie })).body.user.email, owner.email)

  // El equipo de BVA también escribe correo y contraseña aquí, pero la contraseña sola NO abre sesión:
  // se entrega el paso del segundo factor y la sesión llega al completarlo.
  const admin = await call('POST', '/auth/login', { body: ADMIN })
  assert.equal(admin.status, 200, JSON.stringify(admin.body))
  assert.equal(admin.body.kind, 'mfa')
  assert.equal(admin.cookie, null)
  const adminSession = await fullAdminLogin(m.SuperAdmin, (path, o) => call('POST', path, { body: o.body, cookie: o.cookie }), ADMIN)
  assert.equal((await call('GET', '/admin/auth/me', { cookie: adminSession.cookie })).status, 200)

  const wrong = await call('POST', '/auth/login', { body: { email: owner.email, password: 'NoEsLaClave2026' } })
  assert.equal(wrong.status, 401)
  assert.equal(wrong.cookie, null)
  const unknown = await call('POST', '/auth/login', { body: { email: 'nadie@nada.cr', password: 'ClaveSegura2026' } })
  assert.equal(unknown.status, 401)
  assert.equal(unknown.body.error, wrong.body.error, 'el mismo mensaje: no revela si el correo existe')
})

test('ingreso: con cuenta en dos negocios gana la contraseña; si es la misma, se elige el negocio después', async () => {
  const email = 'ana@dos-negocios.cr'
  const one = await m.Tenant.create({ slug: 'negocio-uno', name: 'Negocio Uno', status: 'active' })
  const two = await m.Tenant.create({ slug: 'negocio-dos', name: 'Negocio Dos', status: 'trial' })
  await m.User.createUser({ tenantId: one.id, email, password: 'ClaveDelUno2026', fullName: 'Ana', role: 'owner' }, { rounds: 4 })
  const second = await m.User.createUser({ tenantId: two.id, email, password: 'ClaveDelDos2026', fullName: 'Ana', role: 'owner' }, { rounds: 4 })

  const byPassword = await call('POST', '/auth/login', { body: { email, password: 'ClaveDelDos2026' } })
  assert.equal(byPassword.status, 200, JSON.stringify(byPassword.body))
  assert.equal(String(byPassword.body.user.tenantId), String(two.id))

  // Sin la contraseña correcta no se muestra ningún negocio.
  const bad = await call('POST', '/auth/login', { body: { email, password: 'OtraClave2026x' } })
  assert.equal(bad.status, 401)
  assert.doesNotMatch(JSON.stringify(bad.body), /Negocio/)

  // Misma contraseña en los dos negocios.
  const first = await m.User.scope('withPassword').findOne({ where: { tenantId: one.id, email } })
  await m.User.update({ passwordHash: first!.passwordHash }, { where: { id: second.id } })
  const choose = await call('POST', '/auth/login', { body: { email, password: 'ClaveDelUno2026' } })
  assert.equal(choose.status, 200)
  assert.equal(choose.body.kind, 'choose')
  assert.equal(choose.cookie, null, 'no abre sesión hasta elegir')
  assert.deepEqual(choose.body.tenants.map((t: any) => t.name).sort(), ['Negocio Dos', 'Negocio Uno'])
  const picked = await call('POST', '/auth/login', { body: { email, password: 'ClaveDelUno2026', tenantSlug: 'negocio-uno' } })
  assert.equal(picked.status, 200)
  assert.equal(String(picked.body.user.tenantId), String(one.id))

  // Una cuenta bloqueada no aparece para elegir: «elija el negocio» no confirma su contraseña.
  await m.SecurityBlock.blockUser('user', second.id, email, 'Prueba')
  try {
    const single = await call('POST', '/auth/login', { body: { email, password: 'ClaveDelUno2026' } })
    assert.equal(single.status, 200, JSON.stringify(single.body))
    assert.equal(single.body.kind, 'user')
    assert.equal(String(single.body.user.tenantId), String(one.id))
    await m.SecurityBlock.blockUser('user', first!.id, email, 'Prueba')
    const none = await call('POST', '/auth/login', { body: { email, password: 'ClaveDelUno2026' } })
    assert.equal(none.status, 401)
    assert.doesNotMatch(JSON.stringify(none.body), /Negocio/)
  } finally {
    await m.SecurityBlock.destroy({ where: { subjectId: [first!.id, second.id] } })
  }
})

test('olvidé mi contraseña: solo con el correo, un enlace por cada negocio, sin el identificador', async () => {
  const before = devOutbox.length
  const res = await call('POST', '/auth/forgot', { body: { email: 'ana@dos-negocios.cr' } })
  assert.equal(res.status, 202)
  const sent = devOutbox.slice(before).filter((mail) => mail.to === 'ana@dos-negocios.cr')
  assert.equal(sent.length, 2)
  for (const mail of sent) assert.doesNotMatch(mail.text, /negocio-uno|negocio-dos/)
  assert.equal((await call('POST', '/auth/forgot', { body: { email: 'nadie@nada.cr' } })).status, 202)
})

test('registro sin identificador: se crea a partir del nombre y no aparece en la bienvenida', async () => {
  const body = { companyName: 'Café La Esquina', sector: 'ecommerce', fullName: 'Leo Mora', email: 'leo@esquina.cr', password: 'ClaveSegura2026', termsAccepted: true, privacyAccepted: true, ...LEGAL }
  const first = await call('POST', '/tenants/register', { body })
  assert.equal(first.status, 201, JSON.stringify(first.body))
  assert.equal(first.body.tenant.slug, 'cafe-la-esquina')
  const again = await call('POST', '/tenants/register', { body: { ...body, email: 'otra@esquina.cr' } })
  assert.equal(again.status, 201)
  assert.match(again.body.tenant.slug, /^cafe-la-esquina-[a-z0-9]+$/)
  const welcome = [...devOutbox].reverse().find((mail) => mail.to === 'leo@esquina.cr')!
  assert.doesNotMatch(welcome.text, /identificador|cafe-la-esquina/)
  assert.match(welcome.text, /Ingrese con su correo y su contraseña/)
})
