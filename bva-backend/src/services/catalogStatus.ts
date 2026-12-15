import { Op, col, fn } from 'sequelize'
import { Agent, AgentLicense, Product, Service, Tenant } from '../models/index.js'
import { WahaSession } from '../models/waha.js'
import { AgentProduct } from '../models/agentCommerce.js'
import { sellableAgentCodes } from './agentCatalog.js'
import type { Id } from '../models/shared.js'

/** Agentes que responden con el catálogo: sin productos ni servicios no pueden dar precios. */
export const CATALOG_AGENTS = Object.freeze(['atencion', 'rag', 'ventas', 'redes', 'multimedia'])

/** `agents`: solo en la empresa BVA, los agentes que vende (también son su catálogo). */
export type CatalogStatus = { services: number; products: number; agents: number; empty: boolean }

/** Agentes vendibles y activos de la tienda de BVA (agent_products). */
const bvaAgentCount = () => AgentProduct.count({ where: { kind: 'agent', isActive: true, code: { [Op.in]: sellableAgentCodes() } } })

/** Productos y servicios activos de una empresa. */
export async function catalogStatus(tenantId: Id): Promise<CatalogStatus> {
  const [services, products, tenant] = await Promise.all([
    Service.count({ where: { tenantId, isActive: true } }),
    Product.count({ where: { tenantId, isActive: true } }),
    Tenant.findByPk(tenantId, { attributes: ['id', 'isPlatform'] }),
  ])
  const agents = tenant?.isPlatform ? await bvaAgentCount() : 0
  return { services, products, agents, empty: services + products + agents === 0 }
}

export type CatalogAlert = { tenantId: string; name: string; slug: string; whatsapp: boolean; agents: string[] }

const countByTenant = async (model: typeof Service | typeof Product, ids: string[]) =>
  new Map(
    ((await (model as typeof Service).findAll({
      attributes: ['tenantId', [fn('COUNT', col('id')), 'total']],
      where: { tenantId: { [Op.in]: ids }, isActive: true },
      group: ['tenantId'],
      raw: true,
    })) as unknown as Array<{ tenantId: unknown; total: unknown }>).map((r) => [String(r.tenantId), Number(r.total) || 0]),
  )

/**
 * Empresas activas cuyo bot de WhatsApp o agentes de catálogo trabajan sin ningún producto ni
 * servicio: responden «una persona le confirma» a todo lo que sea precio. Para /admin.
 */
export async function catalogAlerts(now = new Date()): Promise<CatalogAlert[]> {
  const [licenses, sessions] = await Promise.all([
    AgentLicense.findAll({
      where: AgentLicense.activeAt(now),
      include: [{ model: Agent, attributes: ['code'], where: { code: { [Op.in]: [...CATALOG_AGENTS] }, isActive: true } }],
      attributes: ['tenantId'],
    }),
    WahaSession.findAll({ where: { enabled: true }, attributes: ['tenantId'] }),
  ])
  const agentsOf = new Map<string, Set<string>>()
  for (const l of licenses) {
    const id = String(l.tenantId)
    const code = (l as unknown as { Agent: { code: string } }).Agent.code
    agentsOf.set(id, (agentsOf.get(id) ?? new Set()).add(code))
  }
  const withWhatsapp = new Set(sessions.map((s) => String(s.tenantId)))
  const ids = [...new Set([...agentsOf.keys(), ...withWhatsapp])]
  if (!ids.length) return []
  const [tenants, services, products] = await Promise.all([
    Tenant.findAll({ where: { id: { [Op.in]: ids }, status: { [Op.in]: ['trial', 'active'] } }, attributes: ['id', 'name', 'slug', 'isPlatform'], order: [['name', 'ASC']] }),
    countByTenant(Service, ids),
    countByTenant(Product, ids),
  ])
  const bvaAgents = tenants.some((t) => t.isPlatform) ? await bvaAgentCount() : 0
  return tenants
    .filter((t) => (services.get(String(t.id)) ?? 0) + (products.get(String(t.id)) ?? 0) + (t.isPlatform ? bvaAgents : 0) === 0)
    .map((t) => ({ tenantId: String(t.id), name: t.name, slug: t.slug, whatsapp: withWhatsapp.has(String(t.id)), agents: [...(agentsOf.get(String(t.id)) ?? [])].sort() }))
}
