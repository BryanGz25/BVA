import type { Transaction } from 'sequelize'
import { AGENTS, LICENSE_PROPOSAL } from 'bva-agents'
import { AGENT_PACK_DEFAULTS, EXTRA_RUNS_DEFAULT } from '../config/agentCatalog.js'
import { config } from '../config/env.js'
import { AgentProduct, type ProductKind } from '../models/agentCommerce.js'

/** Agentes que se venden a clientes: los internos de BVA y los que no tienen precio, no. */
export const sellableAgentCodes = (): string[] =>
  AGENTS.filter((a) => !a.platformOnly && (LICENSE_PROPOSAL[a.code]?.monthlyCRC ?? 0) > 0).map((a) => a.code)

export const agentName = (code: string): string => AGENTS.find((a) => a.code === code)?.name ?? code

/** Ejecuciones al mes que trae un agente según la propuesta (0 = sin tope definido). */
export const proposalRuns = (code: string): number => LICENSE_PROPOSAL[code]?.includedRuns ?? 0

/**
 * Crea en `agent_products` lo que falte del catálogo inicial. Nunca modifica una fila existente:
 * desde ese momento el precio y el cupo los decide BVA en /admin.
 */
export async function ensureAgentProducts(transaction?: Transaction): Promise<number> {
  const wanted: { kind: ProductKind; code: string; name: string; price: number; includedRuns: number; agentCodes: string[] }[] = [
    ...sellableAgentCodes().map((code) => ({
      kind: 'agent' as const,
      code,
      name: agentName(code),
      price: LICENSE_PROPOSAL[code].monthlyCRC,
      includedRuns: proposalRuns(code),
      agentCodes: [code],
    })),
    ...AGENT_PACK_DEFAULTS.map((p) => ({ kind: 'pack' as const, code: p.code, name: p.name, price: p.price, includedRuns: 0, agentCodes: [...p.agents] })),
    { kind: 'extra_runs' as const, code: EXTRA_RUNS_DEFAULT.code, name: EXTRA_RUNS_DEFAULT.name, price: EXTRA_RUNS_DEFAULT.price, includedRuns: EXTRA_RUNS_DEFAULT.runs, agentCodes: [] },
  ]
  let created = 0
  for (const item of wanted) {
    const [, isNew] = await AgentProduct.findOrCreate({
      where: { kind: item.kind, code: item.code },
      defaults: { ...item, price: item.price.toFixed(2) },
      transaction,
    })
    if (isNew) created++
  }
  return created
}

/** Montos de una compra: el IVA se suma al precio publicado y se redondea a céntimos. */
export function amounts(unitPrice: string | number, quantity = 1, taxRate = config.payments.taxRate) {
  const subtotal = Math.round(Number(unitPrice) * quantity * 100) / 100
  const tax = Math.round(subtotal * taxRate) / 100
  return { subtotal: subtotal.toFixed(2), taxRate: taxRate.toFixed(2), tax: tax.toFixed(2), total: (subtotal + tax).toFixed(2) }
}

/** Producto tal como lo ve el cliente: precio sin y con IVA, y qué agentes incluye. */
export function productView(p: AgentProduct) {
  const a = amounts(p.price)
  return {
    id: p.id,
    kind: p.kind,
    code: p.code,
    name: p.name,
    price: a.subtotal,
    tax: a.tax,
    total: a.total,
    currency: p.currency,
    includedRuns: p.includedRuns,
    agents: p.agentCodes.map((code) => ({ code, name: agentName(code), runs: proposalRuns(code) })),
    isActive: p.isActive,
  }
}
