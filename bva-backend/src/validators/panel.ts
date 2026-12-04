/** Esquemas del panel de la empresa que no son de un módulo: solicitudes propias y bajas de cuenta. */
import type { FieldRule } from '../middlewares/validateRequest.js'
import { optionalText } from '../utils/validate.js'

/** POST /account/deletion-requests { password, reason? } — la contraseña se compara en el controlador. */
export const deletionRequestSchema = {
  password: ((value) => value) satisfies FieldRule<unknown>,
  reason: ((value) => optionalText(value, 'Motivo', 500) ?? null) satisfies FieldRule<string | null>,
}
