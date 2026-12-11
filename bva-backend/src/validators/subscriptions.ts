/** Esquemas de suscripciones y pagos de las empresas (super administrador). */
import { partial, type FieldRule } from '../middlewares/validateRequest.js'
import { ACCEPTED_PAYMENT_METHODS, PAYMENT_STATUSES } from '../models/billing.js'
import { DUE_FILTERS } from '../services/billingService.js'
import { HttpError } from '../utils/httpError.js'
import { dayValue, moneyValue, refId, todayIn } from '../utils/tenantData.js'
import { boolean, oneOf, optionalText } from '../utils/validate.js'
import { pageSchema, queryId, queryOneOf, someChange } from './common.js'

export const PLANS = ['starter', 'growth', 'pro'] as const
export const SUBSCRIPTION_STATUSES = ['trialing', 'active', 'past_due', 'cancelled'] as const
const CYCLES = ['monthly', 'yearly'] as const
const CURRENCIES = ['CRC', 'USD'] as const

const bad = (message: string) => new HttpError(400, message)
const renew: FieldRule<boolean> = (value) => (value === undefined ? false : boolean(value, 'Renovar'))
/** Renovar el periodo solo tiene sentido con un pago recibido. */
const renewsOnlyPaid = ({ renew: renews, status }: { renew: boolean; status: string }) => {
  if (renews && status !== 'paid') throw bad('Solo un pago recibido renueva el periodo')
}

const subscriptionFields = {
  plan: ((value) => oneOf(value, PLANS, 'Plan')) satisfies FieldRule<(typeof PLANS)[number]>,
  status: ((value) => oneOf(value, SUBSCRIPTION_STATUSES, 'Estado')) satisfies FieldRule<(typeof SUBSCRIPTION_STATUSES)[number]>,
  billingCycle: ((value) => oneOf(value, CYCLES, 'Forma de cobro')) satisfies FieldRule<(typeof CYCLES)[number]>,
  price: ((value) => moneyValue(value, 'Precio')) satisfies FieldRule<string>,
  currency: ((value) => oneOf(value, CURRENCIES, 'Moneda')) satisfies FieldRule<(typeof CURRENCIES)[number]>,
  currentPeriodStart: ((value) => dayValue(value, 'Inicio del periodo')) satisfies FieldRule<string>,
  currentPeriodEnd: ((value) => dayValue(value, 'Fin del periodo')) satisfies FieldRule<string>,
}
const changes = partial(subscriptionFields)

/** POST /admin/subscriptions { tenantId, plan, price, currentPeriodStart, currentPeriodEnd, status?, billingCycle?, currency? } */
export const newSubscriptionSchema = {
  tenantId: ((value) => refId(value, 'Empresa')) satisfies FieldRule<string>,
  ...changes,
}
export const newSubscriptionOptions = {
  check: (values: { plan?: string; price?: string; currentPeriodStart?: string; currentPeriodEnd?: string }) => {
    if (!values.plan || values.price === undefined || !values.currentPeriodStart || !values.currentPeriodEnd) {
      throw bad('Indique el plan, el precio y las fechas del periodo')
    }
  },
}
/** PATCH /admin/subscriptions/:id — plan, precio, estado o periodo. */
export const subscriptionChangesSchema = changes
export const subscriptionChangesOptions = { check: someChange }

/** GET /admin/subscriptions?tenantId=&status=&due=grace|expired&page= */
export const subscriptionListSchema = {
  ...pageSchema,
  tenantId: queryId('Empresa'),
  status: queryOneOf(SUBSCRIPTION_STATUSES, 'Estado'),
  due: queryOneOf(DUE_FILTERS, 'Vencimiento'),
}

/** POST /admin/subscriptions/:id/payments { amount, method, status?, paidOn?, reference?, renew? } */
export const newPaymentSchema = {
  amount: ((value) => moneyValue(value, 'Monto', { min: 0.01 })) satisfies FieldRule<string>,
  // BVA solo recibe SINPE Móvil o transferencia bancaria.
  method: ((value) => oneOf(value, ACCEPTED_PAYMENT_METHODS, 'Forma de pago')) satisfies FieldRule<(typeof ACCEPTED_PAYMENT_METHODS)[number]>,
  status: ((value) => (value === undefined ? 'paid' : oneOf(value, PAYMENT_STATUSES, 'Estado'))) satisfies FieldRule<(typeof PAYMENT_STATUSES)[number]>,
  paidOn: ((value) => (value === undefined ? todayIn('America/Costa_Rica') : dayValue(value, 'Fecha'))) satisfies FieldRule<string>,
  reference: ((value) => optionalText(value, 'Comprobante', 100) ?? null) satisfies FieldRule<string | null>,
  renew,
}
export const newPaymentOptions = { check: renewsOnlyPaid }

/** PATCH /admin/payments/:id { status: paid | rejected, renew? } */
export const paymentResolutionSchema = {
  status: ((value) => oneOf(value, ['paid', 'rejected'] as const, 'Estado')) satisfies FieldRule<'paid' | 'rejected'>,
  renew,
}
export const paymentResolutionOptions = { check: renewsOnlyPaid }

/** GET /admin/payments?tenantId=&status=&page= */
export const paymentListSchema = { ...pageSchema, tenantId: queryId('Empresa'), status: queryOneOf(PAYMENT_STATUSES, 'Estado') }
