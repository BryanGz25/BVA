import type { JsonSchema } from './types.js'

/** Entrada no válida: el backend la convierte en 400. */
export class AgentInputError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AgentInputError'
  }
}

/* ---------- Constructores de esquemas JSON ---------- */

export const s = {
  string: (description?: string, extra: Partial<JsonSchema> = {}): JsonSchema => ({ type: 'string', description, ...extra }),
  nullableString: (description?: string): JsonSchema => ({ type: ['string', 'null'], description }),
  number: (description?: string): JsonSchema => ({ type: 'number', description }),
  integer: (description?: string): JsonSchema => ({ type: 'integer', description }),
  boolean: (description?: string): JsonSchema => ({ type: 'boolean', description }),
  enum: (values: string[], description?: string): JsonSchema => ({ type: 'string', enum: values, description }),
  array: (items: JsonSchema, description?: string, extra: Partial<JsonSchema> = {}): JsonSchema => ({
    type: 'array',
    items,
    description,
    ...extra,
  }),
  /** Objeto donde todas las propiedades son obligatorias salvo las de `optional`. */
  object: (properties: Record<string, JsonSchema>, optional: string[] = []): JsonSchema => ({
    type: 'object',
    properties,
    required: Object.keys(properties).filter((key) => !optional.includes(key)),
    additionalProperties: false,
  }),
}

/* ---------- Validación de salidas contra el esquema ---------- */

const typeOf = (value: unknown): string => {
  if (value === null) return 'null'
  if (Array.isArray(value)) return 'array'
  if (typeof value === 'number') return Number.isInteger(value) ? 'integer' : 'number'
  return typeof value
}

const matchesType = (value: unknown, type: NonNullable<JsonSchema['type']>): boolean => {
  const actual = typeOf(value)
  const types = Array.isArray(type) ? type : [type]
  return types.some((t) => t === actual || (t === 'number' && actual === 'integer'))
}

/** Devuelve la lista de problemas (vacía si el valor cumple el esquema). */
export function validate(schema: JsonSchema, value: unknown, path = 'resultado'): string[] {
  if (schema.type && !matchesType(value, schema.type)) return [`${path} debe ser ${JSON.stringify(schema.type)}`]
  if (schema.enum && !schema.enum.includes(value as never)) return [`${path} debe ser uno de ${schema.enum.join(', ')}`]

  const errors: string[] = []
  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) errors.push(`${path} necesita al menos ${schema.minItems} elementos`)
    if (schema.maxItems !== undefined && value.length > schema.maxItems) errors.push(`${path} admite como máximo ${schema.maxItems} elementos`)
    if (schema.items) value.forEach((item, i) => errors.push(...validate(schema.items as JsonSchema, item, `${path}[${i}]`)))
  } else if (value && typeof value === 'object' && schema.properties) {
    const record = value as Record<string, unknown>
    for (const key of schema.required ?? []) {
      if (!(key in record)) errors.push(`falta ${path}.${key}`)
    }
    for (const [key, child] of Object.entries(schema.properties)) {
      if (key in record) errors.push(...validate(child, record[key], `${path}.${key}`))
    }
  }
  return errors
}

/* ---------- Lectura de entradas (del usuario o de la IA) ---------- */

type TextOptions = { max: number; min?: number }

export function asObject(raw: unknown, label = 'La entrada'): Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new AgentInputError(`${label} debe ser un objeto JSON`)
  return raw as Record<string, unknown>
}

export function text(raw: unknown, field: string, { max, min = 1 }: TextOptions): string {
  if (typeof raw !== 'string' || raw.trim().length < min) throw new AgentInputError(`Indica ${field}`)
  const value = raw.trim()
  if (value.length > max) throw new AgentInputError(`${field} admite como máximo ${max} caracteres`)
  return value
}

export function optionalText(raw: unknown, field: string, options: TextOptions): string | null {
  return raw === undefined || raw === null || raw === '' ? null : text(raw, field, options)
}

export function oneOf<T extends string>(raw: unknown, field: string, values: readonly T[], fallback?: T): T {
  if ((raw === undefined || raw === null) && fallback !== undefined) return fallback
  if (typeof raw !== 'string' || !values.includes(raw as T)) {
    throw new AgentInputError(`${field} debe ser uno de: ${values.join(', ')}`)
  }
  return raw as T
}

export function listOf<T extends string>(raw: unknown, field: string, values: readonly T[], fallback: T[]): T[] {
  if (raw === undefined || raw === null) return fallback
  if (!Array.isArray(raw) || raw.length === 0) throw new AgentInputError(`${field} debe ser una lista con al menos un valor`)
  return [...new Set(raw.map((item) => oneOf(item, field, values)))]
}

export function integer(raw: unknown, field: string, min: number, max: number, fallback?: number): number {
  if ((raw === undefined || raw === null) && fallback !== undefined) return fallback
  const value = typeof raw === 'string' ? Number(raw) : raw
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    throw new AgentInputError(`${field} debe ser un entero entre ${min} y ${max}`)
  }
  return value
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

/** Fecha YYYY-MM-DD → Date (00:00 UTC). */
export function isoDate(raw: unknown, field: string): Date {
  if (typeof raw !== 'string' || !ISO_DATE.test(raw)) throw new AgentInputError(`${field} debe tener el formato AAAA-MM-DD`)
  const date = new Date(`${raw}T00:00:00.000Z`)
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== raw) throw new AgentInputError(`${field} no es una fecha válida`)
  return date
}

const DAY_MS = 86_400_000
export const MAX_RANGE_DAYS = 366

/** Rango [desde, hasta] inclusivo → [from, to) en UTC. Máximo un año. */
export function dateRange(rawFrom: unknown, rawTo: unknown): { from: Date; to: Date } {
  const from = isoDate(rawFrom, 'desde')
  const to = new Date(isoDate(rawTo, 'hasta').getTime() + DAY_MS)
  if (to <= from) throw new AgentInputError('"hasta" debe ser igual o posterior a "desde"')
  if (to.getTime() - from.getTime() > MAX_RANGE_DAYS * DAY_MS) throw new AgentInputError(`El rango no puede pasar de ${MAX_RANGE_DAYS} días`)
  return { from, to }
}

/** Minutos que la zona está adelantada respecto de UTC en ese instante (Costa Rica: −360). */
function zoneOffsetMinutes(instant: Date, timezone: string): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: timezone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
    })
      .formatToParts(instant)
      .map((p) => [p.type, p.value]),
  )
  const asUtc = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute), Number(parts.second))
  return Math.round((asUtc - Math.floor(instant.getTime() / 1000) * 1000) / 60_000)
}

/** Instante UTC de la medianoche de `day` (AAAA-MM-DD) en la zona de la empresa. */
export function zonedMidnight(day: string, timezone: string): Date {
  const guess = new Date(`${day}T00:00:00.000Z`)
  // Dos pasadas: la segunda corrige si la zona cambia de horario (verano) cerca de esa medianoche.
  const first = new Date(guess.getTime() - zoneOffsetMinutes(guess, timezone) * 60_000)
  return new Date(guess.getTime() - zoneOffsetMinutes(first, timezone) * 60_000)
}

/** Suma días a una fecha AAAA-MM-DD. */
export const addLocalDays = (day: string, days: number): string =>
  new Date(new Date(`${day}T00:00:00.000Z`).getTime() + days * DAY_MS).toISOString().slice(0, 10)

/**
 * Instante UTC de `day` a la hora local `hhmm` («09:30», hasta «24:00») en la zona de la empresa.
 * Como `zonedMidnight`, corrige en dos pasadas si la zona cambia de horario ese día.
 */
export function zonedTime(day: string, hhmm: string, timezone: string): Date {
  const match = /^(\d{2}):(\d{2})$/.exec(hhmm)
  if (!match) throw new AgentInputError(`Hora no válida: ${hhmm}`)
  const minutes = Number(match[1]) * 60 + Number(match[2])
  const guess = new Date(new Date(`${day}T00:00:00.000Z`).getTime() + minutes * 60_000)
  const first = new Date(guess.getTime() - zoneOffsetMinutes(guess, timezone) * 60_000)
  return new Date(guess.getTime() - zoneOffsetMinutes(first, timezone) * 60_000)
}

/**
 * Rango [desde, hasta] inclusivo de días LOCALES de la empresa → [from, to) en instantes UTC.
 * "El 25" en Costa Rica va del 25 a las 00:00 al 26 a las 00:00 hora de Costa Rica (06:00 UTC).
 */
export function localRange(rawFrom: unknown, rawTo: unknown, timezone: string): { from: Date; to: Date } {
  const { from, to } = dateRange(rawFrom, rawTo)
  return { from: zonedMidnight(from.toISOString().slice(0, 10), timezone), to: zonedMidnight(to.toISOString().slice(0, 10), timezone) }
}

/** Fecha y hora locales de un instante: `{ fecha: '2026-11-25', hora: '09:00' }` (24 horas). */
export function localClock(iso: string, timezone: string): { fecha: string; hora: string } {
  const instant = new Date(iso)
  const fecha = instant.toLocaleDateString('en-CA', { timeZone: timezone })
  const hora = instant.toLocaleTimeString('en-GB', { timeZone: timezone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
  return { fecha, hora }
}

/** Fecha local AAAA-MM-DD en la zona de la empresa, desplazada `offsetDays` días. */
export function localDate(now: Date, timezone: string, offsetDays = 0): string {
  const today = now.toLocaleDateString('en-CA', { timeZone: timezone })
  return new Date(new Date(`${today}T00:00:00.000Z`).getTime() + offsetDays * DAY_MS).toISOString().slice(0, 10)
}

/** Fecha de la entrada o, si no viene, la de hoy + `offsetDays` en la zona de la empresa. */
export function dateOrDefault(raw: unknown, field: string, clock: { now: Date; timezone: string } | undefined, offsetDays: number): string {
  if (raw === undefined || raw === null || raw === '') {
    return localDate(clock?.now ?? new Date(), clock?.timezone ?? 'America/Costa_Rica', offsetDays)
  }
  isoDate(raw, field)
  return raw as string
}

/** Recorta un texto para la bitácora. */
export const clip = (value: string, max = 120) => (value.length > max ? `${value.slice(0, max - 1)}…` : value)

/**
 * Tema de un texto libre para la bitácora, sin copiar el texto (puede traer datos personales).
 * Devuelve la etiqueta del primer patrón que coincide o `fallback`.
 */
export function topicOf(value: unknown, topics: ReadonlyArray<readonly [label: string, pattern: RegExp]>, fallback = 'otro tema'): string {
  const text = String(value ?? '')
  return topics.find(([, pattern]) => pattern.test(text))?.[0] ?? fallback
}

/** Resumen sin datos personales de un texto libre: tema y largo, nunca el contenido. */
export const describeText = (label: string, value: unknown, topic?: string) =>
  `${label}${topic ? ` sobre ${topic}` : ''} (${String(value ?? '').length} caracteres)`

/* ---------- Imágenes ---------- */

const IMAGE_FIELDS = ['imagen', 'imagenes', 'image', 'images', 'adjunto', 'adjuntos', 'archivo', 'foto', 'fotos'] as const
const INLINE_IMAGE = /data:image\/[a-z.+-]+;base64,/i

/**
 * El motor solo envía texto al proveedor de IA (DeepSeek no lee imágenes). Si llega una imagen,
 * se rechaza con un mensaje claro en vez de dejar que la IA invente su contenido.
 */
export function rejectImages(body: Record<string, unknown>, hint: string): void {
  const field = IMAGE_FIELDS.find((key) => body[key] !== undefined && body[key] !== null && body[key] !== '')
  const inline = Object.values(body).some((value) => typeof value === 'string' && INLINE_IMAGE.test(value))
  if (field || inline) {
    throw new AgentInputError(`El proveedor de IA configurado no lee imágenes. ${hint}`)
  }
}
