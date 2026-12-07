/**
 * Precios de la página modular, en colones por mes y sin IVA. Son los mismos de
 * bva-frontend/src/config/pricing.ts (una prueba del frontend comprueba que coincidan): el sitio
 * los publica y aquí se usan para los datos de ejemplo, así la factura cuadra con la cotización.
 */
import type { ModuleKey } from './modules.js'

export const IVA_RATE = 0.13
/** Monto sin IVA → precio con IVA, redondeado a la centena (igual que el sitio). */
export const withIva = (net: number) => Math.round((net * (1 + IVA_RATE)) / 100) * 100

export const MODULAR_BASE_NET = 49_900
export const MONTHLY_CAP_NET = 149_900
export const MODULE_NET_PRICES: Readonly<Record<ModuleKey, number>> = Object.freeze({
  crm: 19_900,
  appointments: 19_900,
  tourism: 24_900,
  commerce: 24_900,
  campaigns: 14_900,
  ai_agents: 29_900,
})
/** Descuento por paquete sobre los módulos, de mayor a menor cantidad. */
export const BUNDLE_DISCOUNTS: readonly { minModules: number; rate: number }[] = Object.freeze([
  { minModules: 5, rate: 0.15 },
  { minModules: 3, rate: 0.1 },
])

const round100 = (amount: number) => Math.round(amount / 100) * 100

/** Mensualidad con IVA de la página modular con esos módulos: base + módulos − paquete, con tope. */
export function modularMonthly(modules: readonly ModuleKey[]): number {
  const list = modules.reduce((sum, key) => sum + withIva(MODULE_NET_PRICES[key] ?? 0), 0)
  const rate = BUNDLE_DISCOUNTS.find((d) => modules.length >= d.minModules)?.rate ?? 0
  return Math.min(withIva(MODULAR_BASE_NET) + list - round100(list * rate), withIva(MONTHLY_CAP_NET))
}
