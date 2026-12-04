/** Esquema de la subida de archivos de la empresa (PDF, PNG, JPG o XML de hasta 2 MB). */
import type { FieldRule } from '../middlewares/validateRequest.js'
import { decodeContent, detectKind, type FileKind } from '../services/fileStorage.js'
import { text } from '../utils/validate.js'

/** POST /files { name, contentBase64 } — el tipo se reconoce por el contenido, no por el nombre. */
export const uploadSchema = {
  name: ((value) => text(value, 'Nombre', 150)) satisfies FieldRule<string>,
  contentBase64: ((value) => {
    const data = decodeContent(value)
    return { data, kind: detectKind(data) }
  }) satisfies FieldRule<{ data: Buffer; kind: FileKind }>,
}
