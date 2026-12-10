/**
 * Modelo de precios de BVA, en colones por mes. Única fuente de precios del sitio: la tabla de
 * planes, la vista previa de la página blanca y el plan modular leen de aquí. Cada monto se
 * escribe sin IVA y se publica con el IVA incluido (withIva). Los nombres, descripciones y
 * beneficios visibles están en content/es.ts (pricing).
 * Cada cliente tiene su propio backend (servidor, base de datos y respaldos): la base de cada
 * plan cubre ese costo fijo y los módulos suman funciones sobre el mismo servidor.
 *
 * Los montos se pueden cambiar desde el panel de BVA (Configuración): al arrancar, el sitio pide
 * los vigentes y applyPricing() reemplaza estos valores (son `let` para que quien los importa vea
 * el cambio). Si el servidor no responde, quedan los de aquí.
 */

/** IVA de Costa Rica sobre servicios. */
export const IVA_RATE = 0.13

/** Monto sin IVA → precio publicado con IVA, redondeado a la centena (44 900 → 50 700). */
export const withIva = (net: number): number => Math.round((net * (1 + IVA_RATE)) / 100) * 100

/** Días de prueba gratis de una página nueva (blanca o modular), desde que se publica. */
export const TRIAL_DAYS = 7

/** Pago anual: se cobran estos meses y se reciben 12 (2 meses gratis). */
export const ANNUAL_MONTHS_CHARGED = 10

/**
 * Precios sin IVA por defecto (los mismos del backend). Las claves de los módulos son las del
 * catálogo del backend (bva-backend/src/config/modules.ts), así lo que se vende se puede activar.
 */
export type NetPricing = {
  blankPlans: Record<string, number>
  modularBase: number
  monthlyCap: number
  modules: Record<string, number>
}
export const DEFAULT_NET_PRICING: Readonly<NetPricing> = Object.freeze({
  blankPlans: { basica: 44_900, negocio: 59_900, premium: 79_900 },
  modularBase: 54_900,
  monthlyCap: 154_900,
  modules: { crm: 24_900, appointments: 24_900, tourism: 29_900, commerce: 29_900, campaigns: 19_900, ai_agents: 34_900 },
})

const withIvaAll = (table: Record<string, number>) =>
  Object.freeze(Object.fromEntries(Object.entries(table).map(([key, net]) => [key, withIva(net)])))

/** Tope de la página modular: aunque active todos los módulos, nunca paga más que esto al mes. */
export let MONTHLY_CAP = withIva(DEFAULT_NET_PRICING.monthlyCap)

/** Planes de la página blanca (todos con su panel de administración). */
export let BLANK_PLAN_PRICES: Readonly<Record<string, number>> = withIvaAll(DEFAULT_NET_PRICING.blankPlans)

/** Página modular: sitio web + panel de administración, siempre incluido. */
export let MODULAR_BASE_PRICE = withIva(DEFAULT_NET_PRICING.modularBase)

/** Mensualidad de cada módulo (con IVA). */
export let MODULE_PRICES: Readonly<Record<string, number>> = withIvaAll(DEFAULT_NET_PRICING.modules)

let version = 0
const listeners = new Set<() => void>()

/** Cuántas veces cambiaron los precios desde que cargó la página (para volver a dibujar). */
export const pricingVersion = () => version
export function onPricingChange(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const samePrices = (a: Readonly<Record<string, number>>, b: Readonly<Record<string, number>>) =>
  Object.keys(a).length === Object.keys(b).length && Object.entries(a).every(([key, value]) => b[key] === value)

/**
 * Usa estos precios sin IVA. Lo que falte toma el valor por defecto. Devuelve true si algo cambió
 * (solo entonces avisa a quien escucha).
 */
export function applyPricing(net: NetPricing): boolean {
  const blank = withIvaAll({ ...DEFAULT_NET_PRICING.blankPlans, ...net.blankPlans })
  const modules = withIvaAll({ ...DEFAULT_NET_PRICING.modules, ...net.modules })
  const base = withIva(net.modularBase)
  const cap = withIva(net.monthlyCap)
  const changed = base !== MODULAR_BASE_PRICE || cap !== MONTHLY_CAP || !samePrices(blank, BLANK_PLAN_PRICES) || !samePrices(modules, MODULE_PRICES)
  if (!changed) return false
  BLANK_PLAN_PRICES = blank
  MODULE_PRICES = modules
  MODULAR_BASE_PRICE = base
  MONTHLY_CAP = cap
  version += 1
  listeners.forEach((listener) => listener())
  return true
}

/** Descuento por paquete sobre los módulos, de mayor a menor cantidad. */
export const BUNDLE_DISCOUNTS: readonly { minModules: number; rate: number }[] = Object.freeze([
  { minModules: 5, rate: 0.15 },
  { minModules: 3, rate: 0.1 },
])
