import { HttpError } from './httpError.js'
import { ValidationError } from './validationError.js'

/** Nombre visible de cada campo, para no mostrar nombres internos de columnas. */
export type FieldLabels = Readonly<Record<string, string>>

type SequelizeItem = {
  path?: string | null
  validatorKey?: string | null
  validatorName?: string | null
  type?: string | null
  origin?: string | null
  message?: string
}

/**
 * Mensaje en español según la regla que falló. Nunca se devuelve el texto de Sequelize; la única
 * excepción son los validadores propios de los modelos (sin `validatorName`), cuyo mensaje
 * escribimos nosotros en español (p. ej. «La fecha de fin debe ser posterior a la de inicio»).
 */
function itemMessage(item: SequelizeItem, labels: FieldLabels): string {
  if (item.origin === 'FUNCTION' && !item.validatorName && item.message) return item.message.slice(0, 200)
  const label = (item.path && labels[item.path]) || 'Uno de los datos'
  const key = item.validatorKey ?? ''
  if (key === 'is_null' || key === 'notNull' || item.type === 'notNull Violation') return `${label} es obligatorio`
  if (key === 'len') return `${label} tiene un largo no válido`
  if (key === 'min' || key === 'max') return `${label} está fuera del rango permitido`
  if (key === 'not_unique') return `${label} ya está en uso`
  return `${label} no tiene un formato válido`
}

/**
 * Traduce los errores de validación del ORM a HttpError con mensajes en español, sin filtrar
 * detalles internos (columnas, SQL, valores). Los errores que no reconoce se relanzan tal cual
 * y el manejador central responde 500 genérico.
 *   try { … } catch (error) { toHttpError(error, { title: 'Título' }) }
 */
export function toHttpError(error: unknown, labels: FieldLabels = {}): never {
  if (error instanceof HttpError) throw error
  if (error instanceof ValidationError) throw new HttpError(400, error.message)
  const name = (error as { name?: string } | null)?.name
  const items = ((error as { errors?: SequelizeItem[] } | null)?.errors ?? []).filter(Boolean)
  if (name === 'SequelizeValidationError') {
    throw new HttpError(400, items.length ? itemMessage(items[0]!, labels) : 'Revise los datos enviados')
  }
  if (name === 'SequelizeUniqueConstraintError') {
    const label = items.find((item) => item.path && labels[item.path])
    throw new HttpError(409, label ? `${labels[label.path!]} ya está en uso` : 'Ya existe un registro con esos datos')
  }
  if (name === 'SequelizeForeignKeyConstraintError') {
    throw new HttpError(409, 'El registro está relacionado con otro que no existe o que todavía se usa')
  }
  throw error
}
