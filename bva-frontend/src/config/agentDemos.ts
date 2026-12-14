/**
 * Vista previa de los agentes (/servicios/agentes): con qué negocio de la galería se muestra cada
 * agente por defecto y qué ejemplo de la galería abre «Ver la página completa». Los guiones (lo que
 * le llega, lo que revisa y lo que entrega) están en content/es.ts → agentDemo.scripts.
 */
export const DEMO_BUSINESSES = ['salud', 'belleza', 'cafeteria', 'taller', 'turismo', 'profesional'] as const
export type DemoBusinessId = (typeof DEMO_BUSINESSES)[number]

/** Ejemplo de la galería (config/gallery.ts) de cada negocio. */
export const DEMO_GALLERY: Readonly<Record<DemoBusinessId, string>> = Object.freeze({
  salud: 'clinica-pacientes',
  belleza: 'salon-citas',
  cafeteria: 'restaurante-pedidos',
  taller: 'taller-agenda',
  turismo: 'turismo-reservas',
  profesional: 'profesional-consultas',
})

/** Negocio con el que arranca cada agente: el que mejor muestra lo que hace. */
export const DEMO_DEFAULT_BUSINESS: Readonly<Record<string, DemoBusinessId>> = Object.freeze({
  atencion: 'salud',
  rag: 'salud',
  citas: 'belleza',
  reservas: 'turismo',
  ventas: 'profesional',
  cobros: 'taller',
  inventario: 'cafeteria',
  logistica: 'cafeteria',
  facturas: 'taller',
  contable: 'cafeteria',
  analista: 'profesional',
  rrhh: 'taller',
  cumplimiento: 'salud',
  redes: 'belleza',
  multimedia: 'turismo',
})

/** Ritmo de la reproducción: cuánto tarda cada paso en «trabajar» antes de mostrar su resultado. */
export const DEMO_TIMING = Object.freeze({ inputMs: 700, stepMs: 1100, outputMs: 450 })

/**
 * Agentes listos para probar de verdad en el panel (con la IA y los datos de la empresa). Son los
 * más sencillos: trabajan con datos que toda empresa demo tiene y los cubre la prueba de punta a
 * punta del backend (bva-backend/test/agentsWorking.test.ts).
 */
export const TRYABLE_AGENTS: readonly string[] = Object.freeze(['citas', 'redes', 'multimedia', 'rag', 'cobros', 'inventario'])
export const isTryable = (agent: string) => TRYABLE_AGENTS.includes(agent)
