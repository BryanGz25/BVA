/**
 * Formulario de un agente (lo describe la API en `form`): valores iniciales, cuerpo que espera el
 * agente y campos obligatorios vacíos. Funciones puras.
 */
export type AgentFormField = {
  name: string
  label: string
  kind: 'text' | 'textarea' | 'date' | 'number' | 'select' | 'multiselect'
  required?: boolean
  help?: string
  placeholder?: string
  options?: ReadonlyArray<{ value: string; label: string }>
  min?: number
  max?: number
  default?: string | number | readonly string[]
}

/** Valor de un campo en el formulario: texto (también números y fechas) o lista de opciones. */
export type FormValue = string | string[]
export type FormValues = Record<string, FormValue>

const DAY_MS = 86_400_000
const isoDay = (date: Date, timeZone: string) => date.toLocaleDateString('en-CA', { timeZone })

/** Fecha inicial: 'today', 'tomorrow', 'monthStart' o una fecha AAAA-MM-DD, en la zona de la empresa. */
export function resolveDate(token: unknown, now: Date, timeZone = 'America/Costa_Rica'): string {
  if (token === 'today') return isoDay(now, timeZone)
  if (token === 'tomorrow') return isoDay(new Date(now.getTime() + DAY_MS), timeZone)
  if (token === 'monthStart') return `${isoDay(now, timeZone).slice(0, 8)}01`
  return typeof token === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(token) ? token : ''
}

export function initialValues(fields: readonly AgentFormField[], now = new Date(), timeZone?: string): FormValues {
  const values: FormValues = {}
  for (const field of fields) {
    if (field.kind === 'multiselect') values[field.name] = Array.isArray(field.default) ? [...field.default] : []
    else if (field.kind === 'date') values[field.name] = resolveDate(field.default, now, timeZone)
    else values[field.name] = field.default === undefined ? '' : String(field.default)
  }
  return values
}

/** Campos obligatorios sin llenar (por su etiqueta), para avisar antes de enviar. */
export function missingRequired(fields: readonly AgentFormField[], values: FormValues): string[] {
  return fields
    .filter((field) => field.required)
    .filter((field) => {
      const value = values[field.name]
      return Array.isArray(value) ? value.length === 0 : !String(value ?? '').trim()
    })
    .map((field) => field.label)
}

/**
 * Entrada del agente: números como número, listas como lista y los vacíos fuera (así el agente usa
 * su valor por defecto). "contacto.nombre" va dentro de `contacto`.
 */
export function buildBody(fields: readonly AgentFormField[], values: FormValues): Record<string, unknown> {
  const body: Record<string, unknown> = {}
  for (const field of fields) {
    const raw = values[field.name]
    let value: unknown
    if (Array.isArray(raw)) value = raw.length ? raw : undefined
    else if (!String(raw ?? '').trim()) value = undefined
    else value = field.kind === 'number' ? Number(raw) : String(raw).trim()
    if (value === undefined) continue
    const [head, tail] = field.name.split('.')
    if (tail) body[head] = { ...((body[head] as Record<string, unknown> | undefined) ?? {}), [tail]: value }
    else body[head] = value
  }
  return body
}

/** Marca o desmarca una opción de una lista. */
export const toggleOption = (list: readonly string[], value: string): string[] =>
  list.includes(value) ? list.filter((item) => item !== value) : [...list, value]
