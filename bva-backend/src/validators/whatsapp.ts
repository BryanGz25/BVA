/** Esquemas de las respuestas automáticas de WhatsApp (WAHA). */
import type { FieldRule } from '../middlewares/validateRequest.js'
import { text } from '../utils/validate.js'

/** POST /waha/rules y PATCH /waha/rules/:id { contains, reply } */
export const wahaRuleSchema = {
  contains: ((value) => text(value, 'Palabra o frase clave', 200)) satisfies FieldRule<string>,
  reply: ((value) => text(value, 'Respuesta fija', 1200)) satisfies FieldRule<string>,
}
