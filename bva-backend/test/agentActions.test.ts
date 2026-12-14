import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { Sequelize } from 'sequelize'

/**
 * Acciones reales con el resultado de un agente: WhatsApp (enlace cuando no hay chat), borradores de
 * redes, reportes en PDF en Archivos, facturas de proveedores y asignación de rutas. Solo sobre
 * resultados listos o aprobados, una sola vez, con el rol correcto y sin tocar otra empresa.
 */

const folder = mkdtempSync(join(tmpdir(), 'bva-acciones-'))
process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS ??= '4'
process.env.AGENTS_LLM_API_KEY = ''
process.env.FILES_DIR = folder

const { initModels } = await import('../src/models/index.js')
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')
const { signSessionToken } = await import('../src/utils/jwt.js')
const { syncAgentCatalog } = await import('../src/services/agentService.js')
const { buildPdf, wrap, toWinAnsi } = await import('../src/services/simplePdf.js')
const { waDigits, draftsOf } = await import('../src/services/agentActions.js')
const { missingFor } = await import('../src/services/agentModules.js')

const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(sequelize)

type Who = 'owner' | 'agent' | 'viewer' | 'other'
const auth = {} as Record<Who, string>
const ids = {} as Record<'company' | 'other' | 'owner', string>
let server: Server
let baseUrl = ''

async function cookie(id: unknown, tenantId: unknown, role: string): Promise<string> {
  const session = await m.Session.start({ kind: 'user', subjectId: String(id), tenantId: String(tenantId), ip: '127.0.0.1', userAgent: 'test' })
  return `${config.session.cookieName}=${signSessionToken({ subjectId: String(id), sessionId: session.id, kind: 'user', tenantId: String(tenantId), role }, session.expiresAt, config.jwt)}`
}

async function api(method: string, path: string, who: Who, body?: unknown) {
  const response = await fetch(`${baseUrl}/api${path}`, {
    method,
    headers: { 'content-type': 'application/json', origin: config.corsOrigins[0]!, cookie: auth[who] },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await response.text()
  return { status: response.status, body: text ? JSON.parse(text) : null }
}

/** Una ejecución guardada del agente `code` con esa salida. */
async function runOf(code: string, output: Record<string, unknown>, result: 'ok' | 'revisar' = 'ok', tenantId = ids.company) {
  const agent = await m.Agent.findOne({ where: { code } })
  const run = await m.AgentRun.create({ tenantId, agentId: agent!.id, userId: ids.owner, trigger: 'user', inputSummary: 'prueba', result, output, steps: 2, promptTokens: 10, completionTokens: 10, durationMs: 5 })
  return String(run.id)
}

before(async () => {
  await sequelize.sync({ force: true })
  await syncAgentCatalog()
  const company = await m.Tenant.create({ slug: 'clinica', name: 'Clínica Ñandú', status: 'active' })
  const other = await m.Tenant.create({ slug: 'otra', name: 'Otra', status: 'active' })
  ids.company = String(company.id)
  ids.other = String(other.id)
  for (const moduleKey of ['crm', 'commerce', 'campaigns', 'ai_agents']) await m.TenantModule.create({ tenantId: company.id, moduleKey, enabled: true })
  const user = async (who: Who, tenantId: string, role: string) => {
    const row = await m.User.createUser({ tenantId, email: `${who}@correo.cr`, password: 'ClaveSegura2026', fullName: `Persona ${who}`, role }, { rounds: 4 })
    auth[who] = await cookie(row.id, tenantId, role)
    return row
  }
  ids.owner = String((await user('owner', ids.company, 'owner')).id)
  await user('agent', ids.company, 'agent')
  await user('viewer', ids.company, 'viewer')
  await user('other', ids.other, 'owner')
  server = createApp().listen(0)
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

after(async () => {
  server.close()
  await sequelize.close()
  rmSync(folder, { recursive: true, force: true })
})

test('el PDF es válido, admite tildes y parte las líneas largas', () => {
  const pdf = buildPdf([{ kind: 'title', text: 'Cierre de diciembre · Clínica Ñandú' }, { kind: 'text', text: 'Ingresos ₡25.000 "listos"' }])
  const raw = pdf.toString('latin1')
  assert.ok(raw.startsWith('%PDF-1.4') && raw.trimEnd().endsWith('%%EOF'))
  assert.match(raw, /Cl\xednica \xd1and\xfa/)
  assert.equal(toWinAnsi('₡25 “hola” — ok'), 'CRC 25 "hola" - ok')
  assert.ok(wrap('palabra '.repeat(40), 30).every((line) => line.length <= 30))
})

test('teléfonos de WhatsApp y módulos que le faltan a un agente', () => {
  assert.equal(waDigits('8888 1234'), '50688881234')
  assert.equal(waDigits('+506 8888-1234'), '50688881234')
  assert.equal(waDigits('123'), null)
  assert.deepEqual(missingFor('citas', ['crm']), { data: ['appointments'], action: null })
  assert.deepEqual(missingFor('redes', ['commerce']), { data: [], action: 'campaigns' })
  assert.deepEqual(missingFor('facturas', []), { data: [], action: null })
  // X no es una red de Publicaciones: no se guarda como borrador.
  assert.equal(draftsOf('redes', { publicaciones: [{ red: 'x', texto: 'a', hashtags: [] }, { red: 'facebook', texto: 'Hola', hashtags: ['#CR'] }] }).length, 1)
})

test('la lista de agentes dice qué módulo falta y qué acciones tiene cada uno', async () => {
  const { status, body } = await api('GET', '/agents', 'owner')
  assert.equal(status, 200)
  const citas = body.agents.find((a: { code: string }) => a.code === 'citas')
  assert.deepEqual(citas.missing, { data: ['appointments'], action: null })
  assert.deepEqual(citas.actions, ['whatsapp'])
  const cobros = body.agents.find((a: { code: string }) => a.code === 'cobros')
  assert.deepEqual(cobros.missing, { data: [], action: null })
})

test('WhatsApp: sin chat previo da el enlace con el texto, con el teléfono de la base y no de la IA', async () => {
  const customer = await m.Customer.create({ tenantId: ids.company, fullName: 'José Pérez', phone: '+506 8000-0002' })
  const account = await m.Receivable.create({ tenantId: ids.company, customerId: customer.id, number: 'F-1', issuedAt: '2026-11-01', dueDate: '2026-11-29', amount: '84000.00' })
  const run = await runOf('cobros', { recordatorios: [{ cuentaId: String(account.id), cliente: 'José', canal: 'whatsapp', tono: 'amable', mensaje: 'Saldo de ₡84.000' }], totalVencidoCRC: 84000, resumen: 'r' })
  const { status, body } = await api('POST', `/agent-runs/${run}/actions`, 'agent', { action: 'whatsapp', item: '0' })
  assert.equal(status, 201)
  assert.equal(body.result.mode, 'link')
  assert.equal(body.result.url, `https://wa.me/50680000002?text=${encodeURIComponent('Saldo de ₡84.000')}`)
  assert.equal(body.actions.length, 1)
  // Un mensaje que no existe en el resultado no se envía.
  assert.equal((await api('POST', `/agent-runs/${run}/actions`, 'agent', { action: 'whatsapp', item: '5' })).status, 404)
})

test('WhatsApp de seguimiento deja al prospecto como contactado', async () => {
  const lead = await m.Lead.create({ tenantId: ids.company, fullName: 'Ana Rojas', phone: '88881234', status: 'new' })
  const run = await runOf('ventas', { seguimientos: [{ prospectoId: String(lead.id), nombre: 'Ana', prioridad: 'alta', siguientePaso: 'Llamar', mensaje: 'Hola Ana' }], resumen: 'r' })
  const { status, body } = await api('POST', `/agent-runs/${run}/actions`, 'owner', { action: 'whatsapp', item: '0' })
  assert.equal(status, 201)
  assert.match(body.result.url, /wa\.me\/50688881234/)
  assert.equal((await lead.reload()).status, 'contacted')
})

test('lo que quedó en revisión no se usa hasta que lo aprueben', async () => {
  const run = await runOf('redes', { publicaciones: [{ red: 'facebook', texto: 'Diciembre feliz', hashtags: ['#CostaRica'], horaSugerida: 'martes', ideaVisual: 'foto' }] }, 'revisar')
  assert.equal((await api('POST', `/agent-runs/${run}/actions`, 'owner', { action: 'social_drafts' })).status, 409)
  assert.equal((await api('POST', `/agent-runs/${run}/approve`, 'owner')).status, 200)
  const { status, body } = await api('POST', `/agent-runs/${run}/actions`, 'owner', { action: 'social_drafts' })
  assert.equal(status, 201)
  assert.equal(body.result.count, 1)
  const post = await m.SocialPost.findOne({ where: { tenantId: ids.company } })
  assert.equal(post?.status, 'draft')
  assert.equal(post?.body, 'Diciembre feliz\n\n#CostaRica')
  // Una sola vez: un segundo clic no duplica los borradores.
  assert.equal((await api('POST', `/agent-runs/${run}/actions`, 'owner', { action: 'social_drafts' })).status, 409)
  assert.equal(await m.SocialPost.count({ where: { tenantId: ids.company } }), 1)
})

test('roles: el colaborador no guarda reportes, el auditor no actúa, otra empresa no ve la ejecución', async () => {
  const run = await runOf('contable', { resumen: 'Mes estable', ingresos: 113, impuestos: 13, pedidos: 1, alertas: [], recomendaciones: ['Guardar facturas'] })
  assert.equal((await api('POST', `/agent-runs/${run}/actions`, 'agent', { action: 'report_file' })).status, 403)
  assert.equal((await api('POST', `/agent-runs/${run}/actions`, 'viewer', { action: 'report_file' })).status, 403)
  assert.equal((await api('POST', `/agent-runs/${run}/actions`, 'other', { action: 'report_file' })).status, 404)
  // Una acción que no es de ese agente se rechaza.
  assert.equal((await api('POST', `/agent-runs/${run}/actions`, 'owner', { action: 'assign_dispatches' })).status, 400)
})

test('el reporte contable queda como PDF en los Archivos de la empresa', async () => {
  const run = await runOf('contable', { resumen: 'Mes estable', ingresos: 113, impuestos: 13, pedidos: 1, alertas: ['Revisar IVA'], recomendaciones: [] })
  const { status, body } = await api('POST', `/agent-runs/${run}/actions`, 'owner', { action: 'report_file' })
  assert.equal(status, 201)
  const file = await m.StoredFile.findByPk(body.result.ref)
  assert.equal(file?.mimeType, 'application/pdf')
  assert.match(file!.originalName, /^Cierre contable \d{4}-\d{2}-\d{2}\.pdf$/)
  const stored = readdirSync(join(folder, ids.company))
  assert.ok(stored.includes(file!.storedName))
  assert.match(readFileSync(join(folder, ids.company, file!.storedName)).toString('latin1'), /Revisar IVA/)
})

test('la factura leída queda registrada para revisión y no se repite', async () => {
  const output = {
    esFactura: true, proveedor: { nombre: 'Distribuidora Sol S.A.', identificacion: '3101123456' }, numero: '00100001010000000123',
    clave: '50612122600310112345600100001010000000123100000001', fecha: '2026-12-10', moneda: 'CRC',
    lineas: [{ descripcion: 'Café', cantidad: 20, precioUnitario: 4500, total: 90000 }], subtotal: 108000, impuesto: 14040, total: 122040, observaciones: '',
  }
  const run = await runOf('facturas', output)
  const { status, body } = await api('POST', `/agent-runs/${run}/actions`, 'owner', { action: 'supplier_invoice' })
  assert.equal(status, 201)
  const list = await api('GET', '/supplier-invoices', 'owner')
  assert.equal(list.body.invoices.length, 1)
  assert.equal(list.body.invoices[0].total, '122040.00')
  assert.equal(list.body.invoices[0].id, body.result.ref)
  // La misma factura (misma clave) desde otra ejecución no se registra dos veces.
  const again = await runOf('facturas', output)
  assert.equal((await api('POST', `/agent-runs/${again}/actions`, 'owner', { action: 'supplier_invoice' })).status, 409)
  // Se aprueba una sola vez; la otra empresa no la ve.
  assert.equal((await api('PATCH', `/supplier-invoices/${body.result.ref}`, 'owner', { status: 'approved' })).status, 200)
  assert.equal((await api('PATCH', `/supplier-invoices/${body.result.ref}`, 'owner', { status: 'rejected' })).status, 409)
  assert.equal((await api('GET', '/supplier-invoices', 'other')).body.invoices.length, 0)
})

test('las rutas de logística asignan camión y chofer a los despachos de la empresa', async () => {
  const truck = await m.Vehicle.create({ tenantId: ids.company, plate: 'CL-123', name: 'Camión 1', capacityKg: 1000 })
  const driver = await m.Driver.create({ tenantId: ids.company, fullName: 'Mario Solís' })
  const day = new Date(Date.now() + 86_400_000)
  const mine = await m.Dispatch.create({ tenantId: ids.company, reference: 'D-1', destination: 'San José', scheduledFor: day })
  const foreign = await m.Dispatch.create({ tenantId: ids.other, reference: 'D-9', destination: 'Cartago', scheduledFor: day })
  const run = await runOf('logistica', {
    rutas: [{ camion: 'cl-123', conductor: 'Mario Solís', despachos: [String(mine.id), String(foreign.id)], cargaKg: 100, observaciones: '' }],
    sinAsignar: [], alertas: [], resumen: 'r',
  })
  const { status, body } = await api('POST', `/agent-runs/${run}/actions`, 'owner', { action: 'assign_dispatches' })
  assert.equal(status, 201)
  assert.equal(body.result.count, 1, 'el despacho de otra empresa no se toca')
  await mine.reload()
  assert.equal(String(mine.vehicleId), String(truck.id))
  assert.equal(String(mine.driverId), String(driver.id))
  assert.equal(mine.status, 'assigned')
  assert.equal((await foreign.reload()).vehicleId, null)
})
