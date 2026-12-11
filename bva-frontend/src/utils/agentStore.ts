import { agentStore } from '../content/es'
import type { Product, Subscription } from '../services/agentStoreService'
export const money = (value: string | number) =>
  new Intl.NumberFormat('es-CR', { style: 'currency', currency: 'CRC' }).format(Number(value))
/** Colones → dólares como los cobra PayPal: el mismo redondeo que el servidor (mínimo un centavo). */
export const usd = (crc: string | number, rate: number) => (Math.max(1, Math.round((Number(crc) / rate) * 100)) / 100).toFixed(2)
export const date = (value: string | null) =>
  value ? new Date(value).toLocaleDateString('es-CR') : '—'
export function packSavings(pack: Product, products: Product[]) {
  const singles = pack.agents.map((a) =>
    products.find((p) => p.kind === 'agent' && p.code === a.code),
  )
  return singles.some((p) => !p)
    ? 0
    : Math.max(0, singles.reduce((sum, p) => sum + Number(p!.total), 0) - Number(pack.total))
}
/**
 * ¿Ya está contratado todo lo que trae el producto? Misma regla que el servidor: lo cubren las
 * suscripciones que no están canceladas (incluidas las que terminan al fin del periodo).
 */
export function alreadyOwned(product: Pick<Product, 'agents'>, subscriptions: Pick<Subscription, 'status' | 'agents'>[]) {
  const covered = new Set(subscriptions.filter((s) => s.status !== 'cancelled').flatMap((s) => s.agents.map((a) => a.code)))
  return product.agents.length > 0 && product.agents.every((a) => covered.has(a.code))
}
export const usagePercent = (used: number, included: number, extra: number) =>
  Math.min(100, Math.max(0, included + extra > 0 ? (used / (included + extra)) * 100 : 0))
export const subscriptionLabel = (sub: Pick<Subscription, 'status' | 'graceUntil'>) =>
  sub.status === 'grace' ? agentStore.grace(date(sub.graceUntil)) : agentStore.status[sub.status]
