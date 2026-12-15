import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import type { AddressInfo } from 'node:net'
import type { Server } from 'node:http'
import { Sequelize } from 'sequelize'
import { CATALOG_EMPTY_NOTICE, CATALOG_NO_MATCH_NOTICE, findAgent, type AgentContext, type CatalogResult } from 'bva-agents'

process.env.JWT_SECRET ??= 'secreto-de-prueba-con-mas-de-32-caracteres'
process.env.BCRYPT_ROUNDS ??= '4'
process.env.AGENTS_LLM_API_KEY = ''

const { initModels } = await import('../src/models/index.js')
const { createApp } = await import('../src/app.js')
const { config } = await import('../src/config/env.js')
const { signSessionToken } = await import('../src/utils/jwt.js')
const { syncAgentCatalog } = await import('../src/services/agentService.js')
const { createAgentDataPort, likeTerm } = await import('../src/services/agentDataPort.js')
const { catalogAlerts, catalogStatus } = await import('../src/services/catalogStatus.js')

const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false })
const m = initModels(sequelize)

let server: Server
let baseUrl = ''
const ids: Record<string, string> = {}

const service = (tenantId: string, name: string, extra: Record<string, unknown> = {}) =>
  m.Service.create({ tenantId, name, description: null, durationMin: 30, price: '10000.00', ...extra } as never)
const product = (tenantId: string, name: string, extra: Record<string, unknown> = {}) =>
  m.Product.create({ tenantId, sku: name.slice(0, 8).toUpperCase().replace(/\W/g, ''), name, price: '5000.00', stock: 3, ...extra } as never)

before(async () => {
  await sequelize.sync({ force: true })
  await syncAgentCatalog()
  for (const slug of ['clinica', 'taller', 'vacia']) ids[slug] = String((await m.Tenant.create({ slug, name: slug, status: 'active' })).id)
  await service(ids.clinica!, 'Limpieza dental', { description: 'Incluye pulido' })
  await service(ids.clinica!, 'Blanqueamiento dental')
  await service(ids.clinica!, 'Consulta general')
  await service(ids.clinica!, 'Limpieza dental premium', { isActive: false })
  await product(ids.clinica!, 'Cepillo dental')
  await product(ids.clinica!, 'Descuento 50% en hilo')
  await service(ids.taller!, 'Limpieza de autos')
  // La empresa sin catálogo tiene WhatsApp y el agente de atención: debe salir en la alerta de /admin.
  await m.WahaSession.create({ tenantId: ids.vacia!, session: 'vacia', enabled: true } as never)
  const atencion = await m.Agent.findOne({ where: { code: 'atencion' } })
  await m.AgentLicense.create({ tenantId: ids.vacia!, agentId: atencion!.id, activeFrom: new Date(Date.now() - 1000) })
  server = createApp().listen(0)
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

after(async () => {
  server.close()
  await sequelize.close()
})

const port = (slug: string) => createAgentDataPort(ids[slug]!)
const names = (items: Array<{ name: string }>) => items.map((i) => i.name)

test('busca por palabras, ordena por coincidencias y no mezcla empresas ni trae inactivos', async () => {
  const found = await port('clinica').searchCatalog('¿Cuánto cuesta una limpieza dental?', 15)
  // «limpieza» y «dental» en el nombre (2), luego solo «dental» (1), por nombre.
  assert.deepEqual(names(found), ['Limpieza dental', 'Blanqueamiento dental', 'Cepillo dental'])
  assert.ok(!names(found).includes('Limpieza de autos'), 'otra empresa')
  assert.ok(!names(found).includes('Limpieza dental premium'), 'inactivo')

  // La descripción también cuenta.
  assert.deepEqual(names(await port('clinica').searchCatalog('pulido', 15)), ['Limpieza dental'])
  // Otra empresa con la misma palabra solo ve lo suyo.
  assert.deepEqual(names(await port('taller').searchCatalog('limpieza dental', 15)), ['Limpieza de autos'])
})

test('sin coincidencias devuelve los primeros activos; sin catálogo, una lista vacía', async () => {
  const none = await port('clinica').searchCatalog('ortodoncia', 15)
  assert.equal(none.length, 5)
  assert.deepEqual(await port('vacia').searchCatalog('limpieza', 15), [])
  assert.deepEqual(await port('vacia').searchCatalog(null, 15), [])
})

test('los comodines % y _ del texto del usuario se escapan y no se usan como comodín', async () => {
  assert.equal(likeTerm('50%_a\\'), '%50\\%\\_a\\\\%')
  // «%» y «_» solos no son palabras: no hay búsqueda, así que es el listado normal (no «todo coincide»).
  const wild = await port('clinica').searchCatalog('%_%', 15)
  assert.equal(wild.length, 5)
  // Con texto, el número sí se busca literal.
  assert.deepEqual(names(await port('clinica').searchCatalog('50%', 15)), ['Descuento 50% en hilo'])
})

test('buscar_catalogo avisa a la IA: coincidencias, sin coincidencias y catálogo vacío', async () => {
  const tool = findAgent('rag')!.tools.find((t) => t.name === 'buscar_catalogo')!
  const ctx = (slug: string): AgentContext => ({ tenantId: ids[slug]!, tenantName: slug, currency: 'CRC', timezone: 'America/Costa_Rica', now: new Date(), data: port(slug) })

  const hit = (await tool.execute({ consulta: 'limpieza dental' }, ctx('clinica'))) as CatalogResult
  assert.equal(hit.coincidencias, true)
  assert.equal(hit.catalogoVacio, false)
  assert.equal(hit.resultados[0]!.name, 'Limpieza dental')

  const miss = (await tool.execute({ consulta: 'ortodoncia' }, ctx('clinica'))) as CatalogResult
  assert.equal(miss.coincidencias, false)
  assert.equal(miss.aviso, CATALOG_NO_MATCH_NOTICE)
  assert.equal(miss.resultados.length, 5)

  const empty = (await tool.execute({ consulta: null }, ctx('vacia'))) as CatalogResult
  assert.deepEqual(empty, { resultados: [], coincidencias: false, catalogoVacio: true, aviso: CATALOG_EMPTY_NOTICE })
})

test('estado del catálogo para el panel y alerta de /admin', async () => {
  assert.deepEqual(await catalogStatus(ids.clinica!), { services: 3, products: 2, agents: 0, empty: false })
  assert.deepEqual(await catalogStatus(ids.vacia!), { services: 0, products: 0, agents: 0, empty: true })
  const alerts = await catalogAlerts()
  assert.deepEqual(alerts.map((a) => [a.slug, a.whatsapp, a.agents]), [['vacia', true, ['atencion']]])

  const owner = await m.User.createUser({ tenantId: ids.vacia!, email: 'duena@vacia.cr', password: 'ClaveSegura2026', fullName: 'Dueña', role: 'owner' }, { rounds: 4 })
  const session = await m.Session.start({ kind: 'user', subjectId: String(owner.id), tenantId: ids.vacia!, ip: '127.0.0.1', userAgent: 'test' })
  const cookie = `${config.session.cookieName}=${signSessionToken({ subjectId: String(owner.id), sessionId: session.id, kind: 'user', tenantId: ids.vacia!, role: 'owner' }, session.expiresAt, config.jwt)}`
  const response = await fetch(`${baseUrl}/api/agents/catalog-status`, { headers: { cookie, origin: config.corsOrigins[0] } })
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { services: 0, products: 0, agents: 0, empty: true })
})

test('BVA: su catálogo son los agentes que vende, con el precio de la tienda; las demás empresas no los ven', async () => {
  const { ensureAgentProducts } = await import('../src/services/agentCatalog.js')
  await ensureAgentProducts()
  const bva = await m.Tenant.create({ slug: 'bva-plataforma', name: 'BVA', status: 'active', isPlatform: true } as never)
  // Un agente que BVA apagó en /admin no se ofrece.
  await m.AgentProduct.update({ isActive: false }, { where: { kind: 'agent', code: 'rrhh' } })
  const citas = await m.AgentProduct.findOne({ where: { kind: 'agent', code: 'citas' } })

  const offers = await createAgentDataPort(bva.id, { platformCatalog: true }).searchCatalog('confirmación de citas', 15)
  assert.equal(offers[0]!.name, citas!.name)
  assert.equal(offers[0]!.price, citas!.price)
  assert.match(offers[0]!.detail ?? '', /Licencia mensual de un agente de IA, más IVA \(13 %\)\. Incluye \d+ ejecuciones al mes/)

  const all = await createAgentDataPort(bva.id, { platformCatalog: true }).searchCatalog(null, 50)
  const listed = names(all)
  assert.ok(!listed.some((n) => /Seguimiento de clientes BVA/.test(n)), 'el agente interno no se vende')
  assert.ok(!listed.includes((await m.AgentProduct.findOne({ where: { code: 'rrhh' } }))!.name), 'inactivo')
  assert.ok(!listed.some((n) => /\b(starter|growth)\b|^plan /i.test(n)), 'los planes no se inventan')

  // Sin la marca de BVA (otra empresa, o el bot de una empresa cliente) no aparecen.
  assert.deepEqual(await createAgentDataPort(ids.vacia!).searchCatalog('citas', 15), [])
  const status = await catalogStatus(bva.id)
  assert.equal(status.empty, false)
  assert.ok(status.agents > 0)
})
