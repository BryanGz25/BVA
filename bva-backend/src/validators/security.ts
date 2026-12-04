/** Esquemas de seguridad del super administrador: bloqueos de IP y sesiones. */
import type { FieldRule } from '../middlewares/validateRequest.js'
import { HttpError } from '../utils/httpError.js'
import { oneOf, queryText, text } from '../utils/validate.js'
import { pageSchema } from './common.js'

const IPV4 = /^(\d{1,3}\.){3}\d{1,3}$/
const IPV6 = /^[0-9a-fA-F:]{2,45}$/

/** GET /admin/security/blocks?active=false — por defecto solo los vigentes. */
export const blockListSchema = {
  ...pageSchema,
  onlyActive: ((_v, query) => queryText(query.active, 5) !== 'false') satisfies FieldRule<boolean>,
}

/** POST /admin/security/blocks { kind: 'ip', ip, reason } */
export const newBlockSchema = {
  kind: ((value) => oneOf(value, ['ip'] as const, 'Tipo')) satisfies FieldRule<'ip'>,
  ip: ((value) => {
    const ip = text(value, 'IP', 45)
    if (!IPV4.test(ip) && !IPV6.test(ip)) throw new HttpError(400, 'IP: formato no válido')
    return ip
  }) satisfies FieldRule<string>,
  reason: ((value) => text(value, 'Motivo', 200)) satisfies FieldRule<string>,
}
