import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { Sequelize } from 'sequelize'

process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS ??= '4'

const { initModels } = await import('../src/models/index.js')
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')
const { signSessionToken } = await import('../src/utils/jwt.js')
const { syncAgentCatalog } = await import('../src/services/agentService.js')
const { setExternalFetchForTests } = await import('../src/services/externalData.js')

const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(sequelize)

let server: Server
let baseUrl = ''
const ids = {} as Record<'clinic' | 'hotel' | 'owner' | 'collab' | 'viewer' | 'hotelOwner' | 'superAdmin' | 'clinicRequest' | 'hotelRequest', string>
const auth = {} as Record<'owner' | 'collab' | 'viewer' | 'hotel' | 'admin', string>

/** Abre una sesión real en el servidor y devuelve la cookie (nombre=valor). */
async function sessionCookie(kind: 'user' | 'super_admin', id: string, tenantId: string | null, role: string): Promise<string> {
  const session = await m.Session.start({ kind, subjectId: id, tenantId, ip: '127.0.0.1', userAgent: 'test' })
  const token = signSessionToken({ subjectId: id, sessionId: session.id, kind, tenantId, role }, session.expiresAt, config.jwt)
  return `${config.session.cookieName}=${token}`
}

async function api(method: string, path: string, cookie?: string, body?: unknown) {
  const response = await fetch(`${baseUrl}/api${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...(cookie ? { cookie, origin: config.corsOrigins[0] } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await response.text()
  return { status: response.status, body: text ? JSON.parse(text) : null }
}

before(async () => {
  await sequelize.sync({ force: true })
  await syncAgentCatalog()
  const clinic = await m.Tenant.create({ slug: 'clinica-vida', name: 'Clínica Vida', status: 'active' })
  const hotel = await m.Tenant.create({ slug: 'cabinas-arenal', name: 'Cabinas Arenal', status: 'active', industry: 'tourism' })
  const user = (tenantId: unknown, email: string, role: string, fullName = 'Persona') =>
    m.User.createUser({ tenantId: tenantId as string, email, password: 'ClaveSegura2026', fullName, role }, { rounds: 4 })
  const owner = await user(clinic.id, 'duena@clinica.cr', 'owner', 'Dueña Clínica')
  const collab = await user(clinic.id, 'colab@clinica.cr', 'agent', 'Colaborador')
  const viewer = await user(clinic.id, 'auditor@clinica.cr', 'viewer', 'Auditora')
  const hotelOwner = await user(hotel.id, 'dueno@hotel.cr', 'owner', 'Dueño Hotel')
  const superAdmin = await m.SuperAdmin.createAdmin({ email: 'root@bva.cr', password: 'ClaveMuyLarga2026!', fullName: 'Super Admin' }, { rounds: 4 })
  const clinicRequest = await m.ClientRequest.create({ tenantId: clinic.id, type: 'contact', name: 'Laura', email: 'laura@correo.cr', message: 'Quiero una cita' })
  const hotelRequest = await m.ClientRequest.create({ tenantId: hotel.id, type: 'contact', name: 'Pedro', email: 'pedro@correo.cr', message: 'Reserva' })
  Object.assign(ids, {
    clinic: String(clinic.id), hotel: String(hotel.id), owner: String(owner.id), collab: String(collab.id), viewer: String(viewer.id),
    hotelOwner: String(hotelOwner.id), superAdmin: String(superAdmin.id), clinicRequest: String(clinicRequest.id), hotelRequest: String(hotelRequest.id),
  })
  auth.owner = await sessionCookie('user', ids.owner, ids.clinic, 'owner')
  auth.collab = await sessionCookie('user', ids.collab, ids.clinic, 'agent')
  auth.viewer = await sessionCookie('user', ids.viewer, ids.clinic, 'viewer')
  auth.hotel = await sessionCookie('user', ids.hotelOwner, ids.hotel, 'owner')
  auth.admin = await sessionCookie('super_admin', ids.superAdmin, null, 'super_admin')

  server = createApp().listen(0)
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

after(async () => {
  setExternalFetchForTests(null)
  server.close()
  await sequelize.close()
})

/* ---------- Licencias de agentes desde el panel de super administrador ---------- */

test('licencias: el super administrador las activa, renueva y termina, y queda en la bitácora', async () => {
  const path = `/admin/tenants/${ids.clinic}/agent-licenses`
  const initial = await api('GET', path, auth.admin)
  assert.equal(initial.status, 200)
  assert.equal(initial.body.moduleEnabled, false)
  assert.ok(initial.body.licenses.every((l: { licensed: boolean }) => !l.licensed))
  assert.ok(!initial.body.licenses.some((l: { code: string }) => l.code === 'seguimiento'), 'el agente interno de BVA no aparece para un cliente')

  const granted = await api('PUT', path, auth.admin, { agents: { facturas: true, redes: true }, months: 12 })
  assert.equal(granted.status, 200, JSON.stringify(granted.body))
  const facturas = granted.body.licenses.find((l: { code: string }) => l.code === 'facturas')
  assert.equal(facturas.licensed, true)
  assert.ok(new Date(facturas.activeUntil).getTime() > Date.now() + 300 * 86_400_000)

  // Renovar sin vencimiento no duplica la licencia.
  await api('PUT', path, auth.admin, { agents: { facturas: true } })
  const agent = await m.Agent.findOne({ where: { code: 'facturas' } })
  assert.equal(await m.AgentLicense.count({ where: { tenantId: ids.clinic, agentId: agent!.id } }), 1)

  // La empresa ya ve su licencia en el catálogo.
  const catalog = await api('GET', '/agents', auth.owner)
  assert.equal(catalog.body.agents.find((a: { code: string }) => a.code === 'facturas').licensed, true)

  const ended = await api('PUT', path, auth.admin, { agents: { redes: false } })
  assert.equal(ended.body.licenses.find((l: { code: string }) => l.code === 'redes').licensed, false)
  assert.equal(await m.AgentLicense.count({ where: { tenantId: ids.clinic } }), 2, 'terminar no borra: queda el historial')

  const logs = await m.AuditLog.findAll({ where: { action: 'tenant.agent_licenses.update' } })
  assert.equal(logs.length, 3)
  assert.equal(String(logs[0].tenantId), ids.clinic)
})

test('licencias: valida agentes y plazo, y solo el super administrador entra', async () => {
  const path = `/admin/tenants/${ids.clinic}/agent-licenses`
  assert.equal((await api('PUT', path, auth.admin, { agents: { inventado: true } })).status, 400)
  assert.equal((await api('PUT', path, auth.admin, { agents: { seguimiento: true } })).status, 400, 'agente interno de BVA')
  assert.equal((await api('PUT', path, auth.admin, { agents: { facturas: 'si' } })).status, 400)
  assert.equal((await api('PUT', path, auth.admin, { agents: { facturas: true }, months: 40 })).status, 400)
  assert.equal((await api('PUT', path, auth.admin, { agents: [] })).status, 400)
  assert.equal((await api('GET', '/admin/tenants/999999/agent-licenses', auth.admin)).status, 404)
  assert.equal((await api('GET', path, auth.owner)).status, 403)
  assert.equal((await api('PUT', path, auth.owner, { agents: { facturas: true } })).status, 403)
  assert.equal((await api('GET', path)).status, 401)
})

/* ---------- Bitácora de agentes: aprobar y lo que ve el auditor ---------- */

test('bitácora de agentes: el auditor no recibe la salida y solo owner o admin aprueban', async () => {
  const agent = await m.Agent.findOne({ where: { code: 'redes' } })
  const run = await m.AgentRun.create({
    tenantId: ids.clinic, agentId: agent!.id, userId: ids.owner, trigger: 'user', inputSummary: 'Tema: Navidad',
    result: 'revisar', output: { publicaciones: [{ texto: 'Datos de Laura' }] }, steps: 1, promptTokens: 1, completionTokens: 1, durationMs: 5,
  })
  const asOwner = await api('GET', '/agent-runs', auth.owner)
  const asViewer = await api('GET', '/agent-runs', auth.viewer)
  assert.ok(asOwner.body.runs[0].output)
  assert.equal(asViewer.body.runs.length, asOwner.body.runs.length)
  assert.ok(asViewer.body.runs.every((r: Record<string, unknown>) => !('output' in r)))

  assert.equal((await api('POST', `/agent-runs/${run.id}/approve`, auth.viewer)).status, 403)
  assert.equal((await api('POST', `/agent-runs/${run.id}/approve`, auth.collab)).status, 403)
  assert.equal((await api('POST', `/agent-runs/${run.id}/approve`, auth.hotel)).status, 404)
  const approved = await api('POST', `/agent-runs/${run.id}/approve`, auth.owner)
  assert.equal(approved.status, 200)
  assert.equal(approved.body.run.approvedBy, ids.owner)
})

/* ---------- Solicitudes desde el panel de la empresa ---------- */

test('solicitudes de empresa: cambiar estado, asignar y anotar, con bitácora', async () => {
  const path = `/tenant/requests/${ids.clinicRequest}`
  const assignees = await api('GET', '/tenant/assignees', auth.collab)
  assert.deepEqual(assignees.body.items.map((u: { id: string }) => u.id).sort(), [ids.owner, ids.collab].sort(), 'el visor no se asigna')

  const updated = await api('PATCH', path, auth.collab, { status: 'in_progress', assignedTo: ids.collab })
  assert.equal(updated.status, 200, JSON.stringify(updated.body))
  assert.deepEqual(updated.body.request, { id: ids.clinicRequest, status: 'in_progress', assignedTo: ids.collab })

  const reassigned = await api('PATCH', path, auth.owner, { assignedTo: ids.owner })
  assert.equal(reassigned.body.request.assignedTo, ids.owner)
  assert.equal(await m.RequestAssignment.count({ where: { requestId: ids.clinicRequest } }), 1)

  const note = await api('POST', `${path}/notes`, auth.owner, { body: '  Llamar el lunes  ' })
  assert.equal(note.status, 201)
  assert.equal(note.body.note.body, 'Llamar el lunes')
  assert.equal(note.body.note.author, 'Dueña Clínica')

  const detail = await api('GET', path, auth.collab)
  assert.equal(detail.body.notes.length, 1)
  assert.equal(detail.body.request.status, 'in_progress')

  const unassigned = await api('PATCH', path, auth.owner, { assignedTo: null })
  assert.equal(unassigned.body.request.assignedTo, null)

  const actions = (await m.AuditLog.findAll({ where: { tenantId: ids.clinic } })).map((l) => l.action)
  assert.equal(actions.filter((a) => a === 'tenant.request.update').length, 3)
  assert.ok(actions.includes('tenant.request.note.add'))
  // Las notas de la empresa no se mezclan con las notas internas de BVA.
  assert.equal(await m.RequestNote.count(), 0)
})

test('solicitudes de empresa: sin IDOR entre empresas, el visor no entra y se valida la entrada', async () => {
  const mine = `/tenant/requests/${ids.clinicRequest}`
  const theirs = `/tenant/requests/${ids.hotelRequest}`
  // Otra empresa: 404, igual que si no existiera.
  assert.equal((await api('GET', theirs, auth.owner)).status, 404)
  assert.equal((await api('PATCH', theirs, auth.owner, { status: 'won' })).status, 404)
  assert.equal((await api('POST', `${theirs}/notes`, auth.owner, { body: 'hola' })).status, 404)
  assert.equal((await m.ClientRequest.findByPk(ids.hotelRequest))!.status, 'new')
  // No se asigna a alguien de otra empresa ni al visor.
  assert.equal((await api('PATCH', mine, auth.owner, { assignedTo: ids.hotelOwner })).status, 404)
  assert.equal((await api('PATCH', mine, auth.owner, { assignedTo: ids.viewer })).status, 404)
  // El visor no ve ni cambia datos de clientes.
  assert.equal((await api('GET', mine, auth.viewer)).status, 403)
  assert.equal((await api('PATCH', mine, auth.viewer, { status: 'won' })).status, 403)
  assert.equal((await api('POST', `${mine}/notes`, auth.viewer, { body: 'x' })).status, 403)
  assert.equal((await api('GET', '/tenant/assignees', auth.viewer)).status, 403)
  // Entradas no válidas.
  assert.equal((await api('PATCH', mine, auth.owner, { status: 'ganada' })).status, 400)
  assert.equal((await api('PATCH', mine, auth.owner, {})).status, 400)
  assert.equal((await api('POST', `${mine}/notes`, auth.owner, { body: '' })).status, 400)
  assert.equal((await api('POST', `${mine}/notes`, auth.owner, { body: 'x'.repeat(2001) })).status, 400)
  assert.equal((await api('GET', '/tenant/requests/abc', auth.owner)).status, 400)
  // El super administrador no usa estas rutas (tiene las suyas).
  assert.equal((await api('PATCH', mine, auth.admin, { status: 'won' })).status, 403)
})

/* ---------- Tipo de cambio y clima ---------- */

test('tipo de cambio: con sesión, desde la caché, y 503 si la fuente falla tras reintentar', async () => {
  let calls = 0
  setExternalFetchForTests((async () => {
    calls++
    if (calls === 1) throw new TypeError('fetch failed') // la primera falla: se reintenta
    return new Response(JSON.stringify({ venta: { fecha: '2026-11-30', valor: 512.4 }, compra: { fecha: '2026-11-30', valor: 505.1 } }))
  }) as unknown as typeof fetch)

  assert.equal((await api('GET', '/fx/bccr')).status, 401)
  const first = await api('GET', '/fx/bccr', auth.viewer)
  assert.equal(first.status, 200)
  assert.deepEqual([first.body.rate.buy, first.body.rate.sell, first.body.rate.date], [505.1, 512.4, '2026-11-30'])
  assert.equal(calls, 2, 'un fallo y un reintento')
  await api('GET', '/fx/bccr', auth.owner)
  assert.equal(calls, 2, 'la segunda consulta sale de la caché')

  setExternalFetchForTests((async () => {
    calls++
    return new Response('{}', { status: 500 })
  }) as unknown as typeof fetch)
  calls = 0
  const down = await api('GET', '/fx/bccr', auth.owner)
  assert.equal(down.status, 503)
  assert.equal(calls, 2, 'intenta dos veces como máximo')
})

test('clima: coordenadas de Costa Rica, redondeadas y con caché', async () => {
  const urls: string[] = []
  setExternalFetchForTests((async (url: string) => {
    urls.push(url)
    return new Response(JSON.stringify({ daily: { time: ['2026-11-30'], weather_code: [2], temperature_2m_max: [29], temperature_2m_min: [21], precipitation_probability_max: [40] } }))
  }) as unknown as typeof fetch)

  const ok = await api('GET', '/weather?lat=10.46712&lon=-84.64321', auth.hotel)
  assert.equal(ok.status, 200)
  assert.deepEqual(ok.body.weather.days[0], { date: '2026-11-30', summary: 'Parcialmente nublado', tempMax: 29, tempMin: 21, rainProbability: 40 })
  assert.ok(urls[0].includes('latitude=10.47') && urls[0].includes('longitude=-84.64'))
  await api('GET', '/weather?lat=10.4699&lon=-84.6401', auth.hotel)
  assert.equal(urls.length, 1, 'el mismo punto redondeado sale de la caché')

  assert.equal((await api('GET', '/weather?lat=40.7&lon=-74', auth.hotel)).status, 400)
  assert.equal((await api('GET', '/weather?lat=abc&lon=-84', auth.hotel)).status, 400)
  assert.equal((await api('GET', '/weather', auth.hotel)).status, 400)
  assert.equal((await api('GET', '/weather?lat=10.4&lon=-84.6')).status, 401)
})
