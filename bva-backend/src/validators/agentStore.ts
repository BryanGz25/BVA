/** Esquemas de la tienda de agentes (empresa) y de su venta (super administrador). */
import type { FieldRule } from '../middlewares/validateRequest.js'
import { GATEWAYS, PRODUCT_KINDS, type GatewayName, type ProductKind } from '../models/agentCommerce.js'
import { HttpError } from '../utils/httpError.js'
import { someChange } from './common.js'

const CODE = /^[a-z0-9_]{1,40}$/
const ID = /^[1-9]\d{0,17}$/
const bad = (message: string) => new HttpError(400, message)
const code =
  (message: string): FieldRule<string> =>
  (value) => {
    const text = String(value ?? '')
    if (!CODE.test(text)) throw bad(message)
    return text
  }
/** Resultado de un cobro simulado (solo con la pasarela de desarrollo). */
const outcome: FieldRule<'paid' | 'failed'> = (value) => {
  if (value !== 'paid' && value !== 'failed') throw bad('Resultado no válido')
  return value
}

/** POST /agent-store/orders { kind, code, agentCode?, quantity?, termsAccepted: true, termsVersion } */
export const newOrderSchema = {
  termsAccepted: ((value) => {
    if (value !== true) throw bad('Debe aceptar las condiciones de contratación')
    return true
  }) satisfies FieldRule<true>,
  kind: ((value) => {
    const kind = String(value ?? '')
    if (!(PRODUCT_KINDS as readonly string[]).includes(kind)) throw bad('Tipo de producto no válido')
    return kind as ProductKind
  }) satisfies FieldRule<ProductKind>,
  code: code('Producto no válido'),
  agentCode: ((value) => (value === undefined ? undefined : code('Agente no válido')(value, {}))) satisfies FieldRule<string | undefined>,
  /** La cantidad permitida depende del producto: la revisa el servicio. */
  quantity: ((value) => (value === undefined ? undefined : Number(value))) satisfies FieldRule<number | undefined>,
  /** Qué versión de las condiciones está vigente lo revisa el servicio. */
  termsVersion: ((value) => String(value ?? '')) satisfies FieldRule<string>,
  /** Forma de pago elegida; si está disponible lo revisa el servicio. */
  provider: ((value) => {
    if (value === undefined) return undefined
    if (!(GATEWAYS as readonly unknown[]).includes(value)) throw bad('Forma de pago no válida')
    return value as GatewayName
  }) satisfies FieldRule<GatewayName | undefined>,
}

/** POST /agent-store/trial { agentCode } */
export const trialSchema = { agentCode: code('Agente no válido') }

/** POST …/simulate { outcome: 'paid' | 'failed' } */
export const simulateSchema = { outcome }

/** PUT /admin/agent-sales/products/:id { price?, includedRuns?, isActive? } — sin IVA. */
export const productChangesSchema = {
  price: ((value) => {
    if (value === undefined) return undefined
    const price = Number(value)
    if (!Number.isFinite(price) || price < 0 || price > 10_000_000) throw bad('Precio no válido')
    return price.toFixed(2)
  }) satisfies FieldRule<string | undefined>,
  includedRuns: ((value) => {
    if (value === undefined) return undefined
    const runs = Number(value)
    if (!Number.isInteger(runs) || runs < 0 || runs > 1_000_000) throw bad('Ejecuciones no válidas')
    return runs
  }) satisfies FieldRule<number | undefined>,
  isActive: ((value) => {
    if (value === undefined) return undefined
    if (typeof value !== 'boolean') throw bad('isActive debe ser verdadero o falso')
    return value
  }) satisfies FieldRule<boolean | undefined>,
}
export const productChangesOptions = {
  check: (values: Record<string, unknown>) => {
    try {
      someChange(values)
    } catch {
      throw bad('Nada que cambiar')
    }
  },
}

/** POST /admin/agent-sales/courtesy { tenantId, agentCode, months (1–12), runs? } — regalar un agente. */
export const courtesySchema = {
  tenantId: ((value) => {
    const id = String(value ?? '')
    if (!ID.test(id)) throw bad('Empresa no válida')
    return id
  }) satisfies FieldRule<string>,
  agentCode: code('Agente no válido'),
  months: ((value) => {
    const months = Number(value)
    if (!Number.isInteger(months) || months < 1 || months > 12) throw bad('Meses: de 1 a 12')
    return months
  }) satisfies FieldRule<number>,
  runs: ((value) => {
    if (value === undefined || value === null) return null
    const runs = Number(value)
    if (!Number.isInteger(runs) || runs < 1 || runs > 100_000) throw bad('Ejecuciones no válidas')
    return runs
  }) satisfies FieldRule<number | null>,
}
