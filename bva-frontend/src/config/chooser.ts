/**
 * Reglas de la ayuda para elegir: qué módulos pide cada necesidad y qué plantilla de página
 * blanca corresponde a cada tipo de negocio. Los textos visibles están en content/es.ts (chooser).
 */

/** Módulos de la página modular que resuelven cada necesidad ("mostrar" no necesita ninguno). */
export const NEED_MODULES: Readonly<Record<string, readonly string[]>> = Object.freeze({
  mostrar: [],
  citas: ['appointments'],
  hospedaje: ['tourism'],
  vender: ['commerce'],
  clientes: ['crm'],
  promociones: ['campaigns'],
  responder: ['ai_agents'],
})

/** Plantilla de la página blanca que mejor calza con cada tipo de negocio. */
export const BUSINESS_TEMPLATE: Readonly<Record<string, string>> = Object.freeze({
  restaurante: 'cafeteria',
  belleza: 'belleza',
  turismo: 'cafeteria',
  taller: 'taller',
  tienda: 'cafeteria',
  profesional: 'profesional',
  otro: 'profesional',
})
