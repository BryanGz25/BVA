/**
 * Modelo de precios de BVA, en colones por mes y sin IVA. Única fuente de precios del sitio:
 * la tabla de planes, la vista previa de la página blanca y el plan modular leen de aquí.
 * Los nombres, descripciones y beneficios visibles están en content/es.ts (pricing).
 */

/** Pago anual: se cobran estos meses y se reciben 12 (2 meses gratis). */
export const ANNUAL_MONTHS_CHARGED = 10

/** Tope de la página modular: aunque active todos los módulos, nunca paga más que esto al mes. */
export const MONTHLY_CAP = 34_900

/** Planes de la página blanca. */
export const BLANK_PLAN_PRICES: Readonly<Record<string, number>> = Object.freeze({
  basica: 7_900,
  negocio: 12_900,
  premium: 17_900,
})

/** Página modular: sitio web + panel de administración, siempre incluido. */
export const MODULAR_BASE_PRICE = 9_900

/**
 * Mensualidad de cada módulo. Las claves son las del catálogo del backend
 * (bva-backend/src/config/modules.ts), así lo que se vende es lo que se puede activar.
 */
export const MODULE_PRICES: Readonly<Record<string, number>> = Object.freeze({
  crm: 4_900,
  appointments: 4_900,
  tourism: 6_900,
  commerce: 6_900,
  campaigns: 3_900,
  ai_agents: 7_900,
})

/** Descuento por paquete sobre los módulos, de mayor a menor cantidad. */
export const BUNDLE_DISCOUNTS: readonly { minModules: number; rate: number }[] = Object.freeze([
  { minModules: 5, rate: 0.15 },
  { minModules: 3, rate: 0.1 },
])
