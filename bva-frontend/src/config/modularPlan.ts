/**
 * Precios de referencia de la página modular, en colones por mes (sin IVA).
 * Se cambian solo aquí: el asistente y el resumen los leen de este archivo.
 * Los nombres y descripciones de cada módulo están en content/es.ts (modularPlan.modules).
 */

/** Sitio web + panel de administración: siempre incluido en cualquier plan. */
export const PLAN_BASE_PRICE = 19_900

/** Mensualidad de cada módulo (clave = id del módulo). */
export const MODULE_PRICES: Readonly<Record<string, number>> = Object.freeze({
  citas: 9_900,
  clientes: 12_900,
  inventario: 9_900,
  personal: 11_900,
  tienda: 14_900,
  pagos: 7_900,
  facturacion: 12_900,
  reportes: 6_900,
  atencion: 19_900,
  redes: 14_900,
  analista: 16_900,
})

/** Clave de localStorage donde se guarda el plan armado. */
export const PLAN_STORAGE_KEY = 'bva:pagina-modular:v1'

/** Cuánto dura la marca "Recién activado" en el panel (ms). */
export const PLAN_HIGHLIGHT_MS = 2400
