/**
 * Valores INICIALES del catálogo comercial de agentes. La fuente de verdad es la tabla
 * `agent_products`: al arrancar se crea lo que falte y nunca se pisa lo que BVA haya cambiado
 * desde /admin. Precios en colones, sin IVA. El precio y el cupo de cada agente suelto salen de
 * `LICENSE_PROPOSAL` (paquete bva-agents).
 */
export const AGENT_PACK_DEFAULTS = Object.freeze([
  { code: 'salud', name: 'Salud y citas', agents: ['citas', 'atencion', 'rag', 'redes'], price: 52_900 },
  { code: 'comercio', name: 'Comercio', agents: ['inventario', 'cobros', 'contable', 'facturas'], price: 49_900 },
  { code: 'logistica', name: 'Distribución y logística', agents: ['logistica', 'cobros', 'inventario', 'facturas'], price: 54_900 },
  { code: 'turismo', name: 'Turismo', agents: ['reservas', 'atencion', 'redes', 'multimedia'], price: 52_900 },
  { code: 'servicios', name: 'Servicios profesionales', agents: ['ventas', 'cobros', 'analista', 'atencion'], price: 54_900 },
  { code: 'administracion', name: 'Administración pyme', agents: ['facturas', 'contable', 'rrhh', 'cumplimiento', 'analista'], price: 59_900 },
  {
    code: 'todo',
    name: 'Todo incluido',
    agents: [
      'atencion', 'rag', 'citas', 'reservas', 'ventas', 'cobros', 'inventario', 'logistica', 'facturas', 'contable',
      'analista', 'rrhh', 'cumplimiento', 'redes', 'multimedia',
    ],
    price: 149_900,
  },
])

/** Bloque de ejecuciones extra para un agente. */
export const EXTRA_RUNS_DEFAULT = Object.freeze({ code: 'extra100', name: '100 ejecuciones extra', runs: 100, price: 2_900 })

/**
 * Versión del texto de contratación de agentes (cobro recurrente, IVA, cancelación y reembolso).
 * Debe coincidir con la del sitio (`LEGAL.agentTermsVersion`); al cambiar el texto, cambie ambas.
 */
export const AGENT_TERMS_VERSION = 'agentes-2026-12-01'
