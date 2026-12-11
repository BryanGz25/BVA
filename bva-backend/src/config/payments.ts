/**
 * Pagos de los agentes de IA. Se valida una sola vez al arrancar.
 *
 * - `PAYMENTS_PROVIDER=onvo` (por defecto): pasarela ONVO Pay. Sin sus tres llaves la compra queda
 *   deshabilitada con un mensaje claro; nunca se activa nada sin cobro.
 * - `PAYMENTS_PROVIDER=simulated`: pasarela de prueba para demostrar el flujo sin llaves. Solo se
 *   admite con NODE_ENV=development o test; con cualquier otro valor la API no arranca.
 * - PayPal va aparte y se suma a la anterior: con `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET` y
 *   `PAYPAL_WEBHOOK_ID` el cliente puede elegir pagar con PayPal (en dólares, al tipo de cambio
 *   `AGENTS_CRC_PER_USD`). Sirve para los agentes y para el plan de la plataforma.
 */
export type PaymentMode = 'test' | 'live'

export type PaymentGatewayConfig =
  | { provider: 'simulated'; mode: 'test' }
  | { provider: 'onvo'; mode: PaymentMode; secretKey: string; publicKey: string; webhookSecret: string; apiUrl: string }

/** PayPal: `sandbox` (pruebas) o `live`. La API de cada uno vive en otro dominio. */
export type PaypalConfig = { provider: 'paypal'; mode: PaymentMode; clientId: string; clientSecret: string; webhookId: string; apiUrl: string }

export const PAYPAL_API = { test: 'https://api-m.sandbox.paypal.com', live: 'https://api-m.paypal.com' } as const

export type PaymentsConfig = Readonly<{
  /** null = compra en línea deshabilitada. */
  gateway: PaymentGatewayConfig | null
  /** null = sin PayPal. */
  paypal: PaypalConfig | null
  /** IVA (%) que se suma a los precios publicados. */
  taxRate: number
  trialDays: number
  trialRuns: number
  /** Días que un agente sigue activo después de un cobro fallido. */
  graceDays: number
  /** Horas que vive una compra sin pagar antes de darse por abandonada. */
  orderTtlHours: number
  /** Tipo de cambio de referencia: costo de la IA en colones y monto en dólares de los pagos con PayPal. */
  crcPerUsd: number
}>

export type PaymentsEnv = Record<string, string | undefined>

function number(env: PaymentsEnv, name: string, fallback: number, min: number, max: number, whole = true): number {
  const raw = env[name]?.trim()
  const value = raw ? Number(raw) : fallback
  if (!Number.isFinite(value) || value < min || value > max || (whole && !Number.isInteger(value))) {
    throw new Error(`${name} debe ser un número ${whole ? 'entero ' : ''}entre ${min} y ${max}`)
  }
  return value
}

const keyMode = (key: string): PaymentMode | null =>
  key.startsWith('onvo_test_') ? 'test' : key.startsWith('onvo_live_') ? 'live' : null

function onvoGateway(env: PaymentsEnv, isProduction: boolean): PaymentGatewayConfig | null {
  const secretKey = env.ONVO_SECRET_KEY?.trim() ?? ''
  const publicKey = env.ONVO_PUBLISHABLE_KEY?.trim() ?? ''
  const webhookSecret = env.ONVO_WEBHOOK_SECRET?.trim() ?? ''
  // Sin las tres no se puede cobrar y además comprobar el cobro: queda deshabilitado.
  if (!secretKey || !publicKey || !webhookSecret) return null
  const mode = keyMode(secretKey)
  if (!mode) throw new Error('ONVO_SECRET_KEY debe empezar con onvo_test_ u onvo_live_')
  if (keyMode(publicKey) !== mode) throw new Error('ONVO_PUBLISHABLE_KEY y ONVO_SECRET_KEY deben ser del mismo modo (prueba o real)')
  if (publicKey === secretKey) throw new Error('ONVO_PUBLISHABLE_KEY no puede ser la llave secreta')
  if (!webhookSecret.startsWith('whsec_')) throw new Error('ONVO_WEBHOOK_SECRET debe ser el secreto del webhook (whsec_...)')
  // Con llaves de prueba cualquiera «paga» con una tarjeta de prueba: en producción hay que pedirlo.
  if (isProduction && mode === 'test' && env.PAYMENTS_ALLOW_TEST_IN_PRODUCTION !== 'true') {
    throw new Error('En producción use llaves onvo_live_ (o defina PAYMENTS_ALLOW_TEST_IN_PRODUCTION=true solo en un entorno de ensayo)')
  }
  const apiUrl = (env.ONVO_API_URL?.trim() || 'https://api.onvopay.com/v1').replace(/\/+$/, '')
  if (isProduction && !apiUrl.startsWith('https://')) throw new Error('En producción ONVO_API_URL debe usar https')
  return { provider: 'onvo', mode, secretKey, publicKey, webhookSecret, apiUrl }
}

function gatewayFrom(env: PaymentsEnv): PaymentGatewayConfig | null {
  const provider = env.PAYMENTS_PROVIDER?.trim() || 'onvo'
  if (provider === 'simulated') {
    if (env.NODE_ENV !== 'development' && env.NODE_ENV !== 'test') {
      throw new Error('PAYMENTS_PROVIDER=simulated solo se admite con NODE_ENV=development o test')
    }
    return { provider: 'simulated', mode: 'test' }
  }
  if (provider !== 'onvo') throw new Error('PAYMENTS_PROVIDER debe ser onvo o simulated')
  return onvoGateway(env, env.NODE_ENV === 'production')
}

/**
 * PayPal se activa con sus tres datos (o queda apagado sin ninguno). Con uno o dos la API no arranca:
 * casi seguro es un error al copiarlos. En producción exige `PAYPAL_MODE=live`, como ONVO.
 */
function paypalFrom(env: PaymentsEnv): PaypalConfig | null {
  const clientId = env.PAYPAL_CLIENT_ID?.trim() ?? ''
  const clientSecret = env.PAYPAL_CLIENT_SECRET?.trim() ?? ''
  const webhookId = env.PAYPAL_WEBHOOK_ID?.trim() ?? ''
  const given = [clientId, clientSecret, webhookId].filter(Boolean).length
  if (given === 0) return null
  if (given < 3) throw new Error('PayPal necesita PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET y PAYPAL_WEBHOOK_ID juntos')
  const raw = env.PAYPAL_MODE?.trim() || 'sandbox'
  if (raw !== 'sandbox' && raw !== 'live') throw new Error('PAYPAL_MODE debe ser sandbox o live')
  const mode: PaymentMode = raw === 'live' ? 'live' : 'test'
  if (env.NODE_ENV === 'production' && mode === 'test' && env.PAYMENTS_ALLOW_TEST_IN_PRODUCTION !== 'true') {
    throw new Error('En producción use PAYPAL_MODE=live (o defina PAYMENTS_ALLOW_TEST_IN_PRODUCTION=true solo en un entorno de ensayo)')
  }
  return { provider: 'paypal', mode, clientId, clientSecret, webhookId, apiUrl: PAYPAL_API[mode] }
}

export const parsePayments = (env: PaymentsEnv): PaymentsConfig =>
  Object.freeze({
    gateway: gatewayFrom(env),
    paypal: paypalFrom(env),
    taxRate: number(env, 'AGENTS_TAX_RATE', 13, 0, 50, false),
    trialDays: number(env, 'AGENTS_TRIAL_DAYS', 14, 1, 60),
    trialRuns: number(env, 'AGENTS_TRIAL_RUNS', 50, 1, 1000),
    graceDays: number(env, 'AGENTS_GRACE_DAYS', 5, 0, 30),
    orderTtlHours: number(env, 'AGENTS_ORDER_TTL_HOURS', 24, 1, 168),
    crcPerUsd: number(env, 'AGENTS_CRC_PER_USD', 510, 1, 100_000, false),
  })
