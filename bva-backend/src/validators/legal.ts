/** Esquemas de los textos legales (términos, privacidad, cookies). */
import type { FieldRule } from '../middlewares/validateRequest.js'
import { LEGAL_DOCUMENT_KEYS } from '../models/platformContent.js'
import { HttpError } from '../utils/httpError.js'
import { oneOf, text } from '../utils/validate.js'

const MAX_BODY = 40_000

/** :documento de la URL */
export const legalDocumentParams = {
  documento: ((value) => oneOf(value, LEGAL_DOCUMENT_KEYS, 'Documento')) satisfies FieldRule<(typeof LEGAL_DOCUMENT_KEYS)[number]>,
}

/** PUT /admin/legal/:documento { version, title, body } — texto plano. */
export const legalVersionSchema = {
  version: ((value) => {
    const version = text(value, 'Versión', 40)
    if (!/^[\w.-]+$/.test(version)) throw new HttpError(400, 'Versión: use letras, números, punto y guion')
    return version
  }) satisfies FieldRule<string>,
  title: ((value) => text(value, 'Título', 150)) satisfies FieldRule<string>,
  body: ((value) => text(value, 'Texto', MAX_BODY)) satisfies FieldRule<string>,
}
