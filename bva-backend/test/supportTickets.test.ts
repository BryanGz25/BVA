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
const { devOutbox } = await import('../src/services/mailer.js')
const { DEFAULT_SETTINGS } = await import('../src/services/platformSettings.js')
const { ticketDue } = await import('../src/services/supportTickets.js')

/** Configuración de la plataforma (precios y soporte) y tickets de soporte de las empresas a BVA. */
const db = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(db)
let server: Server
let url: string
const auth: Record<string, string> = {}
const ids: Record<string, string> = {}

async function cookie(kind: 'user' | 'super_admin', id: string, tenantId: string | null, role: string) {
  const session = await m.Session.start({ kind, subjectId: id, tenantId, ip: '127.0.0.1', userAgent: 'test' })
  return `${config.session.cookieName}=${signSessionToken({ subjectId: id, sessionId: session.id, kind, tenantId, role }, session.expiresAt, config.jwt)}`
}
async function api(method: string, path: string, auth = '', body?: unknown) {
  const response = await fetch(`${url}/api${path}`, {
    method,
    headers: { cookie: auth, origin: config.corsOrigins[0]!, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await response.text()
  return { status: response.status, body: (text ? JSON.parse(text) : null) as any }
}

before(async () => {
  await db.sync({ force: true })
  for (const adminRole of ['owner', 'support', 'readonly'] as const) {
    const admin = await m.SuperAdmin.createAdmin({ email: `${adminRole}@bva.cr`, fullName: `Admin ${adminRole}`, password: 'ClaveSegura2026', adminRole }, { rounds: 4 })
    ids[adminRole] = String(admin.id)
    auth[adminRole] = await cookie('super_admin', ids[adminRole], null, 'super_admin')
  }
  const clinic = await m.Tenant.create({ slug: 'clinica', name: 'Clínica Vida', status: 'active' })
  const hotel = await m.Tenant.create({ slug: 'hotel', name: 'Hotel Arenal', status: 'active' })
  ids.clinic = String(clinic.id)
  const user = async (key: string, tenantId: string, role: string, fullName: string) => {
    const created = await m.User.createUser({ tenantId, email: `${key}@correo.cr`, password: 'ClaveSegura2026', fullName, role }, { rounds: 4 })
    ids[key] = String(created.id)
    auth[key] = await cookie('user', ids[key], tenantId, role)
  }
  await user('dueña', ids.clinic, 'owner', 'Dueña Clínica')
  await user('colab', ids.clinic, 'agent', 'Colaborador')
  await user('hotel', String(hotel.id), 'owner', 'Dueño Hotel')
  server = createApp().listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})
after(async () => {
  await new Promise((resolve) => server.close(resolve))
  await db.close()
})

const pricing = () => structuredClone(DEFAULT_SETTINGS.pricing)

test('precios: el dueño los cambia, el sitio los lee y se pueden restaurar', async () => {
  const initial = await api('GET', '/public/pricing')
  assert.equal(initial.status, 200)
  assert.deepEqual(initial.body.pricing, DEFAULT_SETTINGS.pricing)

  const changed = { ...pricing(), modularBase: 59_900, modules: { ...pricing().modules, crm: 27_900 } }
  assert.equal((await api('PUT', '/admin/settings/pricing', auth.support, changed)).status, 403)
  assert.equal((await api('PUT', '/admin/settings/pricing', auth.owner, { ...changed, monthlyCap: 10_000 })).status, 400)
  assert.equal((await api('PUT', '/admin/settings/pricing', auth.owner, { ...changed, modules: { crm: 1 } })).status, 400)
  const saved = await api('PUT', '/admin/settings/pricing', auth.owner, { ...changed, extra: 'se ignora' })
  assert.equal(saved.status, 200)
  assert.equal(saved.body.settings.pricing.custom, true)
  assert.equal(saved.body.settings.pricing.updatedBy, 'Admin owner')
  assert.equal(saved.body.settings.pricing.defaults.modularBase, DEFAULT_SETTINGS.pricing.modularBase)
  assert.equal((await api('GET', '/public/pricing')).body.pricing.modules.crm, 27_900)
  assert.equal((await api('GET', '/admin/settings', auth.readonly)).body.settings.pricing.value.modularBase, 59_900)

  const reset = await api('DELETE', '/admin/settings/pricing', auth.owner)
  assert.equal(reset.body.settings.pricing.custom, false)
  assert.deepEqual((await api('GET', '/public/pricing')).body.pricing, DEFAULT_SETTINGS.pricing)
  const log = await m.AuditLog.findAll({ where: { action: ['settings.pricing', 'settings.pricing_reset'] } })
  assert.equal(log.length, 2)
})

test('tickets: la empresa abre, BVA responde por correo y la empresa no ve las notas internas', async () => {
  assert.equal((await api('PUT', '/admin/settings/support', auth.owner, { firstResponseHours: 0, notifyEmail: null })).status, 400)
  assert.equal((await api('PUT', '/admin/settings/support', auth.owner, { firstResponseHours: 8, notifyEmail: 'soporte@bva.cr' })).status, 200)
  devOutbox.length = 0

  assert.equal((await api('POST', '/tenant/support/tickets', auth['dueña'], { subject: 'No', category: 'technical', body: 'x' })).status, 400)
  assert.equal((await api('POST', '/tenant/support/tickets', auth['dueña'], { subject: 'Error', category: 'technical', priority: 'urgent', body: 'x' })).status, 400)
  const opened = await api('POST', '/tenant/support/tickets', auth['dueña'], { subject: 'No carga la agenda', category: 'technical', body: 'Desde ayer no abre.' })
  assert.equal(opened.status, 201)
  assert.equal(opened.body.ticket.status, 'open')
  const ticketId = opened.body.ticket.id
  assert.equal(devOutbox.at(-1)?.to, 'soporte@bva.cr')
  assert.match(devOutbox.at(-1)!.subject, /No carga la agenda/)

  const own = await api('POST', '/tenant/support/tickets', auth.colab, { subject: 'Duda de factura', category: 'billing', priority: 'low', body: '¿Cuándo vence?' })
  assert.equal(own.status, 201)
  // El colaborador solo ve lo suyo; la dueña ve todo lo de su empresa; otra empresa no ve nada.
  assert.equal((await api('GET', '/tenant/support/tickets', auth.colab)).body.total, 1)
  assert.equal((await api('GET', `/tenant/support/tickets/${ticketId}`, auth.colab)).status, 404)
  assert.equal((await api('GET', '/tenant/support/tickets', auth['dueña'])).body.total, 2)
  assert.equal((await api('GET', `/tenant/support/tickets/${ticketId}`, auth.hotel)).status, 404)
  assert.equal((await api('GET', '/tenant/support/tickets', auth.hotel)).body.total, 0)

  // Bandeja de BVA: conteos, filtros y búsqueda por número.
  const inbox = await api('GET', '/admin/support/tickets?status=active', auth.readonly)
  assert.equal(inbox.status, 200)
  assert.equal(inbox.body.total, 2)
  assert.equal(inbox.body.counts.open, 2)
  assert.equal(inbox.body.counts.unassigned, 2)
  assert.equal(inbox.body.firstResponseHours, 8)
  assert.equal(inbox.body.items[0].tenant.name, 'Clínica Vida')
  assert.equal(inbox.body.items[0].overdue, false)
  assert.equal((await api('GET', `/admin/support/tickets?q=%23${String(ticketId).padStart(6, '0')}`, auth.owner)).body.total, 1)
  assert.equal((await api('GET', '/admin/support/tickets?status=nada', auth.owner)).status, 400)

  const assignees = await api('GET', '/admin/support/assignees', auth.readonly)
  assert.deepEqual(assignees.body.assignees.map((a: any) => a.name), ['Admin owner', 'Admin support'])
  // Solo lectura no responde; soporte sí.
  assert.equal((await api('POST', `/admin/support/tickets/${ticketId}/messages`, auth.readonly, { body: 'Hola' })).status, 403)
  assert.equal((await api('POST', `/admin/support/tickets/${ticketId}/messages`, auth.support, { body: 'x', internal: true, status: 'resolved' })).status, 400)
  const note = await api('POST', `/admin/support/tickets/${ticketId}/messages`, auth.support, { body: 'Revisar el servidor de la agenda', internal: true })
  assert.equal(note.status, 201)
  assert.equal(note.body.ticket.status, 'open')
  assert.equal(note.body.emailed, false)
  const reply = await api('POST', `/admin/support/tickets/${ticketId}/messages`, auth.support, { body: 'Ya quedó, pruebe de nuevo.' })
  assert.equal(reply.status, 201)
  assert.equal(reply.body.ticket.status, 'pending')
  assert.equal(reply.body.ticket.assignee.name, 'Admin support')
  assert.ok(reply.body.ticket.firstResponseAt)
  assert.equal(reply.body.emailed, true)
  assert.equal(devOutbox.at(-1)?.to, 'dueña@correo.cr')

  const thread = await api('GET', `/tenant/support/tickets/${ticketId}`, auth['dueña'])
  assert.equal(thread.body.ticket.status, 'pending')
  assert.deepEqual(thread.body.messages.map((msg: any) => msg.author), ['user', 'admin'])
  assert.equal(thread.body.messages[0].mine, true)
  assert.ok(!JSON.stringify(thread.body).includes('Revisar el servidor'))
  const full = await api('GET', `/admin/support/tickets/${ticketId}`, auth.readonly)
  assert.deepEqual(full.body.messages.map((msg: any) => msg.internal), [false, true, false])
  assert.equal(full.body.messages[1].authorName, 'Admin support')

  // La empresa responde: vuelve a esperar a BVA. Luego lo da por resuelto.
  const back = await api('POST', `/tenant/support/tickets/${ticketId}/messages`, auth['dueña'], { body: 'Sigue igual.' })
  assert.equal(back.body.ticket.status, 'open')
  assert.equal((await api('PATCH', `/tenant/support/tickets/${ticketId}`, auth['dueña'], { status: 'closed' })).status, 400)
  assert.equal((await api('PATCH', `/tenant/support/tickets/${ticketId}`, auth['dueña'], { status: 'resolved' })).body.ticket.status, 'resolved')

  // Asignar, priorizar y cerrar; cerrado no se responde.
  assert.equal((await api('PATCH', `/admin/support/tickets/${ticketId}`, auth.support, { assignedTo: '999' })).status, 404)
  assert.equal((await api('PATCH', `/admin/support/tickets/${ticketId}`, auth.support, {})).status, 400)
  const closed = await api('PATCH', `/admin/support/tickets/${ticketId}`, auth.support, { status: 'closed', priority: 'high', assignedTo: ids.owner })
  assert.equal(closed.status, 200)
  assert.equal(closed.body.ticket.status, 'closed')
  assert.equal(closed.body.ticket.priority, 'high')
  assert.equal(closed.body.ticket.assignee.name, 'Admin owner')
  assert.equal((await api('POST', `/tenant/support/tickets/${ticketId}/messages`, auth['dueña'], { body: 'Otra cosa' })).status, 409)
  assert.equal((await api('POST', `/admin/support/tickets/${ticketId}/messages`, auth.support, { body: 'Hola' })).status, 409)
  assert.equal((await api('GET', '/admin/support/tickets?assignedTo=me', auth.owner)).body.total, 1)
  assert.equal((await api('GET', '/admin/support/tickets?assignedTo=me', auth.support)).body.total, 0)
  assert.equal((await api('GET', '/admin/support/tickets?assignedTo=none&status=open', auth.owner)).body.total, 1)
})

test('tickets: el plazo de respuesta solo corre mientras el ticket espera a BVA', () => {
  const since = new Date('2026-12-09T08:00:00Z')
  assert.deepEqual(ticketDue({ status: 'open', awaitingSince: since }, 4, new Date('2026-12-09T11:00:00Z')), { dueAt: new Date('2026-12-09T12:00:00Z'), overdue: false })
  assert.equal(ticketDue({ status: 'open', awaitingSince: since }, 4, new Date('2026-12-09T12:00:00Z')).overdue, true)
  assert.deepEqual(ticketDue({ status: 'pending', awaitingSince: null }, 4), { dueAt: null, overdue: false })
})

test('decoración: BVA elige la de su sitio y cada empresa la de su página', async () => {
  assert.deepEqual((await api('GET', '/public/decor')).body.decor, { mode: 'auto' })
  assert.equal((await api('PUT', '/admin/settings/decor', auth.support, { mode: 'navidad' })).status, 403)
  assert.equal((await api('PUT', '/admin/settings/decor', auth.owner, { mode: 'carnaval' })).status, 400)
  const saved = await api('PUT', '/admin/settings/decor', auth.owner, { mode: 'patrias' })
  assert.equal(saved.status, 200)
  assert.equal(saved.body.settings.decor.value.mode, 'patrias')
  assert.deepEqual((await api('GET', '/public/decor')).body.decor, { mode: 'patrias' })

  // La empresa empieza sin decoración y la elige desde su panel.
  assert.equal((await api('GET', '/tenants/clinica/site')).body.decor, 'off')
  assert.equal((await api('PATCH', '/tenant/branding', auth.dueña, { decor: 'fiesta' })).status, 400)
  assert.equal((await api('PATCH', '/tenant/branding', auth.colab, { decor: 'navidad' })).status, 403)
  const mine = await api('PATCH', '/tenant/branding', auth.dueña, { decor: 'navidad' })
  assert.equal(mine.status, 200)
  assert.equal(mine.body.branding.decor, 'navidad')
  assert.equal((await api('GET', '/tenants/clinica/site')).body.decor, 'navidad')
  assert.equal((await api('GET', '/tenants/hotel/site')).body.decor, 'off')
})
