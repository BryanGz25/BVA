/**
 * Nivel de modelo de cada agente: cuánta precisión necesita su trabajo.
 * El backend traduce cada nivel a un modelo concreto con sus variables de entorno, así se
 * cambia de modelo (o de proveedor) sin tocar este archivo.
 *
 * - light: redacta mensajes y borradores con datos que ya calcularon las herramientas.
 * - standard: habla con clientes o decide con varias reglas.
 * - advanced: cifras, impuestos, montos exactos o temas legales, donde un error cuesta caro.
 */
export type ModelTier = 'light' | 'standard' | 'advanced'

export const MODEL_TIERS: readonly ModelTier[] = Object.freeze(['light', 'standard', 'advanced'])

export const AGENT_TIERS: Readonly<Record<string, ModelTier>> = Object.freeze({
  citas: 'light',
  redes: 'light',
  multimedia: 'light',
  seguimiento: 'light',

  atencion: 'standard',
  rag: 'standard',
  ventas: 'standard',
  cobros: 'standard',
  inventario: 'standard',
  logistica: 'standard',
  reservas: 'standard',

  analista: 'advanced',
  contable: 'advanced',
  facturas: 'advanced',
  cumplimiento: 'advanced',
  rrhh: 'advanced',
})

/** Nivel de un agente por su código. Un código sin nivel (o ninguno, como el bot de WhatsApp) usa el estándar. */
export const tierOf = (code?: string | null): ModelTier => (code && AGENT_TIERS[code]) || 'standard'
