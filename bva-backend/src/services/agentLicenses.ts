import { Agent, AgentLicense } from '../models/index.js'

/** Agentes con licencia vigente para la empresa y el origen de cada licencia (la más reciente). */
export async function licensedCodes(tenantId: string, now = new Date()): Promise<Map<string, AgentLicense['source']>> {
  const licenses = await AgentLicense.findAll({
    where: { tenantId, ...AgentLicense.activeAt(now) },
    include: [{ model: Agent, attributes: ['code'], where: { isActive: true } }],
    order: [['id', 'DESC']],
  })
  const map = new Map<string, AgentLicense['source']>()
  for (const l of licenses) {
    const code = (l as unknown as { Agent: { code: string } }).Agent.code
    if (!map.has(code)) map.set(code, l.source)
  }
  return map
}
