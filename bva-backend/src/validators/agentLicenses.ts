/** Esquema de las licencias de agentes de una empresa (super administrador). */
import type { FieldRule } from '../middlewares/validateRequest.js'
import { isLicenseMonths } from '../services/agentLicenseService.js'
import { HttpError } from '../utils/httpError.js'
import { boolean } from '../utils/validate.js'
import { objectValue } from './common.js'

const bad = (message: string) => new HttpError(400, message)

/**
 * PUT /admin/tenants/:id/agent-licenses { agents: { facturas: true, rag: false }, months?: 12 | null }
 * Qué códigos puede tener la empresa lo decide el servicio (los internos son solo de BVA).
 */
export const agentLicensesSchema = {
  agents: ((value) => {
    const wanted = Object.entries(objectValue(value, 'Indique los agentes'))
    if (wanted.length === 0) throw bad('Indique los agentes')
    return wanted.map(([code, on]) => {
      if (!/^[a-z0-9_-]{1,40}$/.test(code)) throw bad(`Agente no válido: ${code.slice(0, 40)}`)
      return [code, boolean(on, `Agente ${code}`)] as [string, boolean]
    })
  }) satisfies FieldRule<[string, boolean][]>,
  months: ((value) => {
    const months = value === undefined ? null : value
    if (!isLicenseMonths(months)) throw bad('Plazo: un entero de 1 a 36 meses, o null sin vencimiento')
    return months
  }) satisfies FieldRule<number | null>,
}
