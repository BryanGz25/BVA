import type { Request } from 'express'
import { Op, UniqueConstraintError, ValidationError as SequelizeValidationError, type Transaction, type WhereOptions } from 'sequelize'
import type { AuditEntry } from '../models/security.js'
import type { Id } from '../models/shared.js'
import { audited } from './audit.js'
import { HttpError } from './httpError.js'
import { escapeLike } from './sanitize.js'
import { pageParams, queryText } from './validate.js'

export type TenantRole = 'owner' | 'admin' | 'agent' | 'viewer'

/** Quién opera los datos de la empresa. El tenant sale SIEMPRE de la sesión, nunca del cuerpo. */
export type TenantActor = {
  tenantId: string
  userId: string
  role: TenantRole
  /** owner, admin y agent crean y editan. */
  canWrite: boolean
  /** owner y admin además eliminan, desactivan y cancelan. */
  canManage: boolean
  /** El visor (auditor) lee cifras y estados, pero no contactos ni notas de terceros. */
  seesPersonal: boolean
}

export function tenantActor(req: Request): TenantActor {
  if (req.user?.kind !== 'user' || !req.user.tenantId) throw new HttpError(401, 'Inicie sesión para continuar')
  const role = req.user.role as TenantRole
  return {
    tenantId: req.user.tenantId,
    userId: req.user.id,
    role,
    canWrite: role === 'owner' || role === 'admin' || role === 'agent',
    canManage: role === 'owner' || role === 'admin',
    seesPersonal: role !== 'viewer',
  }
}

/** Nombre reducido para el visor: «María R.» en vez del nombre completo. */
export function maskName(name: string | null | undefined): string | null {
  if (!name) return null
  const [first, ...rest] = name.trim().split(/\s+/)
  const last = rest.at(-1)
  return last ? `${first} ${last.charAt(0).toUpperCase()}.` : (first ?? null)
}

/** Deja el dato solo si el actor puede ver datos personales. */
export const personal = <T>(actor: TenantActor, value: T): T | null => (actor.seesPersonal ? value : null)

const bad = (message: string) => new HttpError(400, message)

/** Id que llega en el cuerpo (número o texto de dígitos). */
export function refId(value: unknown, label: string): string {
  const raw = typeof value === 'number' && Number.isSafeInteger(value) ? String(value) : value
  if (typeof raw !== 'string' || !/^[1-9]\d{0,17}$/.test(raw)) throw bad(`${label}: identificador no válido`)
  return raw
}

export const optionalRefId = (value: unknown, label: string): string | null | undefined =>
  value === undefined ? undefined : value === null || value === '' ? null : refId(value, label)

/** Dinero positivo con dos decimales, como texto (DECIMAL(12,2)). */
export function moneyValue(value: unknown, label: string, { min = 0 } = {}): string {
  const n = typeof value === 'string' && value.trim() ? Number(value) : value
  if (typeof n !== 'number' || !Number.isFinite(n) || n < min || n > 9_999_999_999.99) throw bad(`${label}: monto no válido`)
  if (Math.round(n * 100) !== Number((n * 100).toFixed(6))) throw bad(`${label}: máximo dos decimales`)
  return n.toFixed(2)
}

/** Fecha sin hora (AAAA-MM-DD). */
export function dayValue(value: unknown, label: string): string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw bad(`${label}: use el formato AAAA-MM-DD`)
  const date = new Date(`${value}T00:00:00Z`)
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) throw bad(`${label}: fecha no válida`)
  return value
}

/** Teléfono en formato internacional (+50688888888) o local de 8 dígitos. */
export function phoneValue(value: unknown, label = 'Teléfono'): string | null | undefined {
  if (value === undefined) return undefined
  if (value === null || value === '') return null
  if (typeof value !== 'string') throw bad(`${label}: indique un texto`)
  const clean = value.replace(/[\s()-]/g, '')
  if (!/^\+?\d{8,15}$/.test(clean)) throw bad(`${label} no válido`)
  return clean
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export function optionalEmail(value: unknown, label = 'Correo'): string | null | undefined {
  if (value === undefined) return undefined
  if (value === null || value === '') return null
  if (typeof value !== 'string' || value.length > 254 || !EMAIL.test(value.trim())) throw bad(`${label} no válido`)
  return value.trim().toLowerCase()
}

/** Filtros comunes de las listas: página, búsqueda `q`, estado y rango de fechas, y si se pide CSV. */
export function listParams<S extends string>(req: Request, statuses: readonly S[] = []) {
  const { limit, offset, page } = pageParams(req.query)
  const status = queryText(req.query.status, 20)
  if (status && !(statuses as readonly string[]).includes(status)) throw bad('Estado: valor no válido')
  const from = queryText(req.query.from, 30)
  const to = queryText(req.query.to, 30)
  const asDate = (value: string | undefined, label: string) => {
    if (!value) return undefined
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) throw bad(`${label}: fecha no válida`)
    return date
  }
  const csv = req.query.format === 'csv'
  return {
    limit: csv ? CSV_MAX_ROWS : limit,
    offset: csv ? 0 : offset,
    page: csv ? 1 : page,
    q: queryText(req.query.q, 80),
    status: status as S | undefined,
    from: asDate(from, 'Desde'),
    to: asDate(to, 'Hasta'),
    csv,
  }
}

export const CSV_MAX_ROWS = 5000

/** Búsqueda por texto en varias columnas (LIKE con comodines escapados). */
export const searchWhere = (q: string | undefined, columns: string[]): WhereOptions =>
  q ? { [Op.or]: columns.map((column) => ({ [column]: { [Op.like]: `%${escapeLike(q)}%` } })) } : {}

/** Rango de fechas sobre una columna. */
export function rangeWhere(column: string, from?: Date | string, to?: Date | string): WhereOptions {
  if (!from && !to) return {}
  return { [column]: { ...(from ? { [Op.gte]: from } : {}), ...(to ? { [Op.lte]: to } : {}) } }
}

/** DECIMAL siempre como texto con dos decimales (MySQL ya lo entrega así; SQLite no). */
export const decimal = (value: string | number | null | undefined): string => Number(value ?? 0).toFixed(2)

export const paged = <T>(items: T[], total: number, page: number, limit: number) => ({
  items,
  total,
  page,
  pages: Math.max(1, Math.ceil(total / limit)),
})

/**
 * Escritura con bitácora en una sola transacción. Los errores de validación del modelo
 * se devuelven como 400 y los de unicidad como 409, sin detalles internos.
 */
export async function auditedWrite<T>(
  req: Request,
  work: (transaction: Transaction) => Promise<{ result: T; entry: AuditEntry | AuditEntry[] }>,
  duplicateMessage = 'Ya existe un registro con esos datos',
): Promise<T> {
  try {
    return await audited(req, work)
  } catch (error) {
    if (error instanceof UniqueConstraintError) throw new HttpError(409, duplicateMessage)
    if (error instanceof SequelizeValidationError) {
      throw new HttpError(400, error.errors[0]?.message ?? 'Datos no válidos')
    }
    throw error
  }
}

/** Entrada de bitácora de un recurso del CRM de la empresa. */
export const entry = (actor: TenantActor, action: string, entityType: string, entityId: Id, metadata?: unknown): AuditEntry => ({
  action,
  tenantId: actor.tenantId,
  entityType,
  entityId,
  metadata,
})

/** Día de hoy (AAAA-MM-DD) en la zona horaria de la empresa. */
export function todayIn(timezone: string, at = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(at)
  } catch {
    return at.toISOString().slice(0, 10)
  }
}

/** Minutos que la zona horaria está adelantada respecto de UTC (Costa Rica: -360). */
export function offsetMinutes(timezone: string, at = new Date()): number {
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: timezone, timeZoneName: 'longOffset' }).formatToParts(at)
    const name = parts.find((p) => p.type === 'timeZoneName')?.value ?? 'GMT'
    const match = /GMT([+-])(\d{2}):?(\d{2})?/.exec(name)
    if (!match) return 0
    const minutes = Number(match[2]) * 60 + Number(match[3] ?? 0)
    return match[1] === '-' ? -minutes : minutes
  } catch {
    return 0
  }
}

/** Inicio y fin (UTC) de un día local de la empresa. */
export function dayBounds(day: string, timezone: string): { start: Date; end: Date } {
  const offset = offsetMinutes(timezone, new Date(`${day}T12:00:00Z`))
  const start = new Date(new Date(`${day}T00:00:00Z`).getTime() - offset * 60_000)
  return { start, end: new Date(start.getTime() + 24 * 3600_000) }
}

/** Suma días a una fecha AAAA-MM-DD. */
export function addDays(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

/** Noches entre dos fechas AAAA-MM-DD. */
export const nightsBetween = (from: string, to: string): number =>
  Math.round((new Date(`${to}T00:00:00Z`).getTime() - new Date(`${from}T00:00:00Z`).getTime()) / 86_400_000)
