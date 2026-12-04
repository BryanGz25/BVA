/** Filtros de la bitácora de auditoría y del historial de ingresos (super administrador). */
import type { FieldRule } from '../middlewares/validateRequest.js'
import { dateValue, queryText } from '../utils/validate.js'
import { pageSchema, queryId, queryString } from './common.js'

const queryDateTime =
  (label: string): FieldRule<Date | undefined> =>
  (value) => {
    const raw = queryText(value, 40)
    return raw ? dateValue(raw, label) : undefined
  }

/** GET /admin/audit-logs?action=&tenantId=&actor=&from=&to=&page= */
export const auditListSchema = {
  ...pageSchema,
  action: queryString(80),
  tenantId: queryId('Empresa'),
  actor: queryString(120),
  from: queryDateTime('Desde'),
  to: queryDateTime('Hasta'),
}

/** GET /admin/logins?success=&ip=&identifier=&page= */
export const loginListSchema = {
  ...pageSchema,
  success: ((value) => {
    const raw = queryText(value, 5)
    return raw === 'true' ? true : raw === 'false' ? false : undefined
  }) satisfies FieldRule<boolean | undefined>,
  ip: queryString(45),
  identifier: queryString(120),
}
