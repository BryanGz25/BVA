/**
 * Reglas compartidas por los esquemas de `validators/`: ids, listas con filtros y paginación.
 * Las reglas de campo (texto, correo, dinero…) siguen en `utils/validate.ts` y `utils/tenantData.ts`.
 */
import type { FieldRule } from '../middlewares/validateRequest.js'
import { HttpError } from '../utils/httpError.js'
import { CSV_MAX_ROWS, optionalEmail, phoneValue, refId } from '../utils/tenantData.js'
import { queryText, text } from '../utils/validate.js'

const bad = (message: string) => new HttpError(400, message)
const isCsv = (query: Record<string, unknown>) => query.format === 'csv'

const pageOf = (query: Record<string, unknown>) =>
  Math.min(Math.max(Number.parseInt(String(queryText(query.page, 6) ?? '1'), 10) || 1, 1), 100_000)
const limitOf = (query: Record<string, unknown>) =>
  Math.min(Math.max(Number.parseInt(String(queryText(query.limit, 4) ?? '25'), 10) || 25, 1), 100)

const queryDate =
  (label: string): FieldRule<Date | undefined> =>
  (value) => {
    const raw = queryText(value, 30)
    if (!raw) return undefined
    const date = new Date(raw)
    if (Number.isNaN(date.getTime())) throw bad(`${label}: fecha no válida`)
    return date
  }

/** Solo página y tamaño (?page=2&limit=25, máximo 100 por página). */
export const pageSchema = {
  page: ((_v, q) => pageOf(q)) satisfies FieldRule<number>,
  limit: ((_v, q) => limitOf(q)) satisfies FieldRule<number>,
  offset: ((_v, q) => (pageOf(q) - 1) * limitOf(q)) satisfies FieldRule<number>,
}

/** Filtros comunes de las listas: página, búsqueda `q`, estado, rango de fechas y si se pide CSV. */
export const listSchema = <S extends string>(statuses: readonly S[] = []) => ({
  page: ((_v, q) => (isCsv(q) ? 1 : pageOf(q))) satisfies FieldRule<number>,
  limit: ((_v, q) => (isCsv(q) ? CSV_MAX_ROWS : limitOf(q))) satisfies FieldRule<number>,
  offset: ((_v, q) => (isCsv(q) ? 0 : (pageOf(q) - 1) * limitOf(q))) satisfies FieldRule<number>,
  q: ((value) => queryText(value, 80)) satisfies FieldRule<string | undefined>,
  status: ((value) => {
    const status = queryText(value, 20)
    if (status && !(statuses as readonly string[]).includes(status)) throw bad('Estado: valor no válido')
    return status as S | undefined
  }) satisfies FieldRule<S | undefined>,
  from: queryDate('Desde'),
  to: queryDate('Hasta'),
  csv: ((_v, q) => isCsv(q)) satisfies FieldRule<boolean>,
})

/** Un texto de la query: undefined si no vino o vino repetido. */
export const queryString = (max = 100): FieldRule<string | undefined> => (value) => queryText(value, max)

/** Un valor de la query entre los permitidos (o undefined). */
export const queryOneOf =
  <T extends string>(allowed: readonly T[], label: string): FieldRule<T | undefined> =>
  (value) => {
    const raw = queryText(value, 40)
    if (raw === undefined) return undefined
    if (!(allowed as readonly string[]).includes(raw)) throw bad(`${label}: valor no válido`)
    return raw as T
  }

/** Un id de la query (?customerId=12) o undefined. */
export const queryId =
  (label: string): FieldRule<string | undefined> =>
  (value) => {
    const raw = queryText(value, 20)
    if (raw === undefined) return undefined
    if (!/^[1-9]\d{0,17}$/.test(raw)) throw bad(`${label}: identificador no válido`)
    return raw
  }

/** Una fecha AAAA-MM-DD de la query o undefined. */
export const queryDay =
  (label: string): FieldRule<string | undefined> =>
  (value) => {
    const raw = queryText(value, 10)
    if (raw === undefined) return undefined
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw) || Number.isNaN(new Date(`${raw}T00:00:00Z`).getTime())) throw bad(`${label}: use el formato AAAA-MM-DD`)
    return raw
  }

/** Cliente de una operación: uno existente de la empresa (`customerId`) o uno nuevo (`customer`). */
export type CustomerInput = { id: string } | { fullName: string; email: string | null; phone: string | null }

/**
 * Regla del campo `customer` (mira también `customerId` del mismo cuerpo). Si ya existe un
 * cliente con ese correo o teléfono, el servicio lo reutiliza.
 */
export const customerInput: FieldRule<CustomerInput> = (value, body) => {
  if (body.customerId !== undefined && body.customerId !== null && body.customerId !== '') return { id: refId(body.customerId, 'Cliente') }
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw bad('Cliente: elija uno o escriba sus datos')
  const data = value as Record<string, unknown>
  return {
    fullName: text(data.fullName, 'Nombre del cliente', 150),
    email: optionalEmail(data.email) ?? null,
    phone: phoneValue(data.phone) ?? null,
  }
}

/** Color de marca #RRGGBB. */
export const hexColor = (value: unknown, label = 'Color'): string => {
  const color = text(value, label, 7)
  if (!/^#[0-9A-Fa-f]{6}$/.test(color)) throw bad(`${label}: use el formato #RRGGBB`)
  return color
}

/** Para un PATCH: rechaza un cuerpo sin ningún campo que cambiar. */
export const someChange = (values: Record<string, unknown>) => {
  if (Object.values(values).every((value) => value === undefined)) throw bad('No hay cambios que guardar')
}

/** Un objeto JSON (no lista ni nulo) o undefined si no vino. */
export const objectValue = (value: unknown, message: string): Record<string, unknown> => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw bad(message)
  return value as Record<string, unknown>
}
