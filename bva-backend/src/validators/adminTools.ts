/** Esquemas de la búsqueda general y las exportaciones del panel de BVA. */
import type { FieldRule } from '../middlewares/validateRequest.js'
import { HttpError } from '../utils/httpError.js'
import { queryText } from '../utils/validate.js'

export const EXPORT_KINDS = ['empresas', 'usuarios', 'suscripciones', 'pagos', 'solicitudes', 'bitacora'] as const
export type ExportKind = (typeof EXPORT_KINDS)[number]

/** GET /admin/search?q= — al menos 2 letras. */
export const searchSchema = {
  q: ((value) => {
    const q = queryText(value, 80)?.trim()
    if (!q || q.length < 2) throw new HttpError(400, 'Escriba al menos 2 letras')
    return q
  }) satisfies FieldRule<string>,
}

/** GET /admin/export?tipo= — qué tabla se descarga. */
export const exportSchema = {
  tipo: ((value) => {
    const kind = queryText(value, 20)
    if (!(EXPORT_KINDS as readonly unknown[]).includes(kind)) throw new HttpError(400, 'Tipo de exportación no válido')
    return kind as ExportKind
  }) satisfies FieldRule<ExportKind>,
}
