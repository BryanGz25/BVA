import type { Request } from 'express'
import { HttpError } from './httpError.js'

export type Body = Record<string, unknown>

/** Cuerpo de la petición como objeto; cualquier otra cosa (lista, texto, vacío) se trata como {}. */
export const bodyOf = (req: Request): Body =>
  req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? (req.body as Body) : {}

const bad = (message: string) => new HttpError(400, message)

/** Id numérico de una ruta (/tenants/12). Solo dígitos: nada de texto que llegue a la consulta. */
export function idParam(value: unknown, label = 'Identificador'): string {
  if (typeof value !== 'string' || !/^[1-9]\d{0,17}$/.test(value)) throw bad(`${label} no válido`)
  return value
}

export function text(value: unknown, label: string, max: number, min = 1): string {
  if (typeof value !== 'string') throw bad(`${label}: indique un texto`)
  const trimmed = value.trim()
  if (trimmed.length < min) throw bad(`${label}: es obligatorio`)
  if (trimmed.length > max) throw bad(`${label}: máximo ${max} caracteres`)
  return trimmed
}

/** Texto opcional: undefined si no vino, null si vino vacío o null. */
export function optionalText(value: unknown, label: string, max: number): string | null | undefined {
  if (value === undefined) return undefined
  if (value === null || value === '') return null
  return text(value, label, max)
}

export function oneOf<T extends string>(value: unknown, allowed: readonly T[], label: string): T {
  if (typeof value !== 'string' || !(allowed as readonly string[]).includes(value)) {
    throw bad(`${label}: valor no válido`)
  }
  return value as T
}

export function boolean(value: unknown, label: string): boolean {
  if (typeof value !== 'boolean') throw bad(`${label}: debe ser verdadero o falso`)
  return value
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export function email(value: unknown, label = 'Correo'): string {
  const address = text(value, label, 254).toLowerCase()
  if (!EMAIL.test(address)) throw bad(`${label} no válido`)
  return address
}

/** Solo http(s): bloquea javascript:, data: y otros esquemas que serían XSS en la página del cliente. */
export function httpUrl(value: unknown, label: string, { httpsOnly = false } = {}): string {
  const raw = text(value, label, 500)
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    throw bad(`${label}: dirección no válida`)
  }
  const allowed = httpsOnly ? ['https:'] : ['https:', 'http:']
  if (!allowed.includes(url.protocol)) throw bad(`${label}: debe empezar con ${httpsOnly ? 'https' : 'http o https'}`)
  return url.toString()
}

export function optionalUrl(value: unknown, label: string, options?: { httpsOnly?: boolean }): string | null | undefined {
  if (value === undefined) return undefined
  if (value === null || value === '') return null
  return httpUrl(value, label, options)
}

export function dateValue(value: unknown, label: string): Date {
  if (typeof value !== 'string') throw bad(`${label}: indique una fecha`)
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) throw bad(`${label}: fecha no válida`)
  return date
}

export function integer(value: unknown, label: string, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    throw bad(`${label}: debe ser un entero entre ${min} y ${max}`)
  }
  return value
}

/** Una cadena de la query (?q=abc). Si viene repetida o como objeto, se ignora. */
export const queryText = (value: unknown, max = 100): string | undefined =>
  typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : undefined

/** Página pedida (?page=2&limit=25). Máximo 100 por página. */
export function pageParams(query: Request['query']): { limit: number; offset: number; page: number } {
  const page = Math.min(Math.max(Number.parseInt(String(queryText(query.page, 6) ?? '1'), 10) || 1, 1), 100_000)
  const limit = Math.min(Math.max(Number.parseInt(String(queryText(query.limit, 4) ?? '25'), 10) || 25, 1), 100)
  return { limit, offset: (page - 1) * limit, page }
}

/** Solo copia las claves permitidas: lo demás que mande el cliente se ignora (sin asignación masiva). */
export function pick<T extends Body, K extends string>(body: T, keys: readonly K[]): Partial<Record<K, unknown>> {
  const out: Partial<Record<K, unknown>> = {}
  for (const key of keys) if (key in body) out[key] = body[key]
  return out
}
