/**
 * Modelo de precios de BVA, en colones por mes. Única fuente de precios del sitio: la tabla de
 * planes, la vista previa de la página blanca y el plan modular leen de aquí. Cada monto se
 * escribe sin IVA y se publica con el IVA incluido (withIva). Los nombres, descripciones y
 * beneficios visibles están en content/es.ts (pricing).
 * Cada cliente tiene su propio backend (servidor, base de datos y respaldos): la base de cada
 * plan cubre ese costo fijo y los módulos suman funciones sobre el mismo servidor.
 */

/** IVA de Costa Rica sobre servicios. */
export const IVA_RATE = 0.13

/** Monto sin IVA → precio publicado con IVA, redondeado a la centena (44 900 → 50 700). */
export const withIva = (net: number): number => Math.round((net * (1 + IVA_RATE)) / 100) * 100

/** Días de prueba gratis de una página nueva (blanca o modular), desde que se publica. */
export const TRIAL_DAYS = 7

/** Pago anual: se cobran estos meses y se reciben 12 (2 meses gratis). */
export const ANNUAL_MONTHS_CHARGED = 10

/** Tope de la página modular: aunque active todos los módulos, nunca paga más que esto al mes. */
export const MONTHLY_CAP = withIva(154_900)

/** Planes de la página blanca (todos con su panel de administración). */
export const BLANK_PLAN_PRICES: Readonly<Record<string, number>> = Object.freeze({
  basica: withIva(44_900),
  negocio: withIva(59_900),
  premium: withIva(79_900),
})

/** Página modular: sitio web + panel de administración, siempre incluido. */
export const MODULAR_BASE_PRICE = withIva(54_900)

/**
 * Mensualidad de cada módulo. Las claves son las del catálogo del backend
 * (bva-backend/src/config/modules.ts), así lo que se vende es lo que se puede activar.
 */
export const MODULE_PRICES: Readonly<Record<string, number>> = Object.freeze({
  crm: withIva(24_900),
  appointments: withIva(24_900),
  tourism: withIva(29_900),
  commerce: withIva(29_900),
  campaigns: withIva(19_900),
  ai_agents: withIva(34_900),
})

/** Descuento por paquete sobre los módulos, de mayor a menor cantidad. */
export const BUNDLE_DISCOUNTS: readonly { minModules: number; rate: number }[] = Object.freeze([
  { minModules: 5, rate: 0.15 },
  { minModules: 3, rate: 0.1 },
])
