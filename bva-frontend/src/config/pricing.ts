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

/** Mensualidad de cada módulo (clave = id del módulo en content/es.ts). */
export const MODULE_PRICES: Readonly<Record<string, number>> = Object.freeze({
  citas: 4_900,
  clientes: 4_900,
  inventario: 4_900,
  personal: 3_900,
  tienda: 5_900,
  pagos: 2_900,
  facturacion: 4_900,
  reportes: 2_900,
  atencion: 7_900,
  redes: 5_900,
  analista: 5_900,
})

/** Descuento por paquete sobre los módulos, de mayor a menor cantidad. */
export const BUNDLE_DISCOUNTS: readonly { minModules: number; rate: number }[] = Object.freeze([
  { minModules: 5, rate: 0.15 },
  { minModules: 3, rate: 0.1 },
])
