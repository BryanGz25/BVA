import { Op, col, fn, type WhereOptions } from 'sequelize'
import { Agent, AgentRun } from '../models/index.js'
import { VERIFICATION_PREFIX } from '../models/agents.js'

/**
 * Fiabilidad de los agentes: cómo terminaron las ejecuciones, separando la revisión que el agente
 * pide por diseño (aprobación) de la que queda porque el motor no logró verificar el resultado.
 */
export type Reliability = { total: number; ok: number; approval: number; verification: number; error: number }
export type AgentReliability = Reliability & { code: string; name: string }

const empty = (): Reliability => ({ total: 0, ok: 0, approval: 0, verification: 0, error: 0 })
const num = (value: unknown) => Number(value ?? 0) || 0

type Row = { agentId: unknown; result: string; reviewKind: string | null; total: unknown }

/**
 * Cuenta por agente. Las ejecuciones en «revisar» sin `review_kind` (anteriores al 15/12/2026) se
 * clasifican por su motivo: «Verificación pendiente…» es verificación; lo demás, aprobación.
 */
export async function reliabilityByAgent(where: WhereOptions): Promise<{ total: Reliability; byAgent: AgentReliability[] }> {
  const [rows, legacy] = await Promise.all([
    AgentRun.findAll({
      attributes: ['agentId', 'result', 'reviewKind', [fn('COUNT', col('id')), 'total']],
      where,
      group: ['agentId', 'result', 'reviewKind'],
      raw: true,
    }) as unknown as Promise<Row[]>,
    AgentRun.findAll({
      attributes: ['agentId', [fn('COUNT', col('id')), 'total']],
      where: { [Op.and]: [where, { result: 'revisar', reviewKind: null, reviewReason: { [Op.startsWith]: VERIFICATION_PREFIX } }] },
      group: ['agentId'],
      raw: true,
    }) as unknown as Promise<Array<{ agentId: unknown; total: unknown }>>,
  ])
  const legacyVerification = new Map(legacy.map((r) => [String(r.agentId), num(r.total)]))
  const byId = new Map<string, Reliability>()
  for (const row of rows) {
    const id = String(row.agentId)
    const counts = byId.get(id) ?? empty()
    const n = num(row.total)
    counts.total += n
    if (row.result === 'ok') counts.ok += n
    else if (row.result === 'error') counts.error += n
    else if (row.reviewKind === 'verification') counts.verification += n
    else if (row.reviewKind === 'approval') counts.approval += n
    else {
      const verification = Math.min(n, legacyVerification.get(id) ?? 0)
      counts.verification += verification
      counts.approval += n - verification
    }
    byId.set(id, counts)
  }
  const agents = byId.size
    ? new Map((await Agent.findAll({ where: { id: { [Op.in]: [...byId.keys()] } }, attributes: ['id', 'code', 'name'] })).map((a) => [String(a.id), a]))
    : new Map<string, Agent>()
  const total = empty()
  const byAgent: AgentReliability[] = []
  for (const [id, counts] of byId) {
    for (const key of Object.keys(total) as Array<keyof Reliability>) total[key] += counts[key]
    const agent = agents.get(id)
    byAgent.push({ code: agent?.code ?? id, name: agent?.name ?? id, ...counts })
  }
  byAgent.sort((a, b) => b.total - a.total || a.code.localeCompare(b.code))
  return { total, byAgent }
}
