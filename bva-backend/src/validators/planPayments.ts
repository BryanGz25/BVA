/** Esquemas del pago del plan con PayPal desde el panel de la empresa. */
import type { FieldRule } from '../middlewares/validateRequest.js'
import { HttpError } from '../utils/httpError.js'

/** POST /billing/plan/paypal/confirm { orderId } — el `token` con que PayPal devuelve al cliente. */
export const confirmPlanSchema = {
  orderId: ((value) => {
    const id = String(value ?? '')
    if (!/^[A-Z0-9-]{5,40}$/.test(id)) throw new HttpError(400, 'Pago no válido')
    return id
  }) satisfies FieldRule<string>,
}
