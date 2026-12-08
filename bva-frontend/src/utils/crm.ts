/** Tipos y funciones puras de los módulos del panel: formato, filtros y cuerpo de los formularios. */
import { crm } from '../content/es'

export type CrmRow = { id: string | number } & Record<string, unknown>
export type CrmLine = { productId: string; quantity: string }
export type CrmValues = { [key: string]: string | CrmLine[] | undefined }

export type FieldType = 'text' | 'email' | 'tel' | 'int' | 'money' | 'date' | 'datetime' | 'textarea' | 'select' | 'boolean' | 'customer' | 'lines'
export type CrmOption = { value: string; label: string }
export type CrmField = {
  name: string
  label: string
  type: FieldType
  required?: boolean
  options?: CrmOption[]
  /** Opciones que vienen de la API (servicios, vehículos...). */
  source?: { path: string; label: (row: CrmRow) => string }
  /** El valor elegido se envía como número (por ejemplo la tarifa de IVA). */
  numeric?: boolean
}

export type Access = 'write' | 'manage'
export type DetailSection = { title: string; lines: string[] }
type ActionBase = { id: string; label: string; access: Access | 'read'; when?: (row: CrmRow) => boolean }
export type CrmAction = ActionBase &
  (
    | { kind: 'send'; method: 'POST' | 'PATCH' | 'DELETE'; path: (row: CrmRow) => string; body?: Record<string, unknown>; confirm?: string }
    | { kind: 'form'; method: 'POST' | 'PATCH'; path: (row: CrmRow) => string; fields: CrmField[]; body?: Record<string, unknown>; prefill?: boolean; /** Al editar, envía todos los campos (la API valida el registro completo). */ full?: boolean }
    | { kind: 'detail'; path: (row: CrmRow) => string; sections: (data: unknown) => DetailSection[] }
  )

export type CrmResource = {
  key: keyof typeof crm.resources
  path: string
  search?: boolean
  statuses?: string[]
  /** Nombres de estado propios de este recurso (género distinto al general). */
  labels?: Record<string, string>
  /** `day` envía AAAA-MM-DD; `instant` envía fecha y hora del inicio y fin del día. */
  dates?: 'day' | 'instant'
  csv?: boolean
  title: (row: CrmRow) => string
  details: (row: CrmRow) => (string | null | false | undefined)[]
  badge?: (row: CrmRow) => { value: string; tone: 'ok' | 'info' | 'warn' | 'off' } | null
  create?: { access: Access; fields: CrmField[] }
  actions?: CrmAction[]
}

export const str = (row: CrmRow, key: string): string => {
  const value = row[key]
  return typeof value === 'string' || typeof value === 'number' ? String(value) : ''
}

/** `labels` cambia algunos nombres según el recurso (p. ej. «Anulada» en citas). */
export const valueLabel = (value: string, labels?: Record<string, string>): string => labels?.[value] ?? crm.values[value] ?? value

const MONEY = new Intl.NumberFormat('es-CR', { style: 'currency', currency: 'CRC', maximumFractionDigits: 2 })
export const money = (value: unknown): string => MONEY.format(Number(value ?? 0))

const DAY = new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'short', year: 'numeric' })
const MOMENT = new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** Fecha sin hora: se interpreta al mediodía para que la zona horaria no la corra un día. */
export function day(value: unknown): string {
  if (typeof value !== 'string' || !value) return ''
  const date = new Date(value.length === 10 ? `${value}T12:00:00` : value)
  return Number.isNaN(date.getTime()) ? value : DAY.format(date)
}

export function moment(value: unknown): string {
  if (typeof value !== 'string' || !value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : MOMENT.format(date)
}

/** Porcentaje con coma decimal: 8.3 → «8,3 %». */
export const percent = (value: number): string => `${value.toLocaleString('es-CR')} %`

export const options = (values: readonly string[]): CrmOption[] => values.map((value) => ({ value, label: valueLabel(value) }))

export type CrmFilters = { q: string; status: string; from: string; to: string; page: number }
export const NO_FILTERS: CrmFilters = { q: '', status: '', from: '', to: '', page: 1 }

/** Parámetros de una lista: solo los filtros con valor. */
export function listQuery(filters: CrmFilters, dates?: 'day' | 'instant'): string {
  const params = new URLSearchParams()
  if (filters.q.trim()) params.set('q', filters.q.trim())
  if (filters.status) params.set('status', filters.status)
  const bound = (value: string, time: string) => (dates === 'instant' ? new Date(`${value}T${time}`).toISOString() : value)
  if (dates && filters.from) params.set('from', bound(filters.from, '00:00:00'))
  if (dates && filters.to) params.set('to', bound(filters.to, '23:59:59'))
  if (filters.page > 1) params.set('page', String(filters.page))
  const query = params.toString()
  return query ? `?${query}` : ''
}

/** Fecha y hora en el formato de <input type="datetime-local">, en la hora del navegador. */
export function localDateTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

/** Valores iniciales de un formulario; al editar se toman del registro. */
export function initialValues(fields: CrmField[], row?: CrmRow): CrmValues {
  const values: CrmValues = {}
  for (const field of fields) {
    if (field.type === 'lines') values[field.name] = [{ productId: '', quantity: '1' }]
    else if (!row) values[field.name] = ''
    else if (field.type === 'datetime') values[field.name] = localDateTime(str(row, field.name))
    else if (field.type === 'boolean') values[field.name] = String(Boolean(row[field.name]))
    else values[field.name] = str(row, field.name)
  }
  return values
}

function convert(field: CrmField, raw: string): unknown {
  if (field.type === 'int' || field.type === 'money' || field.numeric) return Number(raw)
  if (field.type === 'boolean') return raw === 'true'
  if (field.type === 'datetime') return new Date(raw).toISOString()
  return raw
}

const textOf = (values: CrmValues, key: string): string => {
  const value = values[key]
  return typeof value === 'string' ? value.trim() : ''
}

/** Primer campo obligatorio sin completar, o null. */
export function missingField(fields: CrmField[], values: CrmValues): string | null {
  for (const field of fields) {
    if (!field.required) continue
    if (field.type === 'lines') {
      const lines = (values[field.name] as CrmLine[] | undefined) ?? []
      if (!lines.some((line) => line.productId)) return field.label
    } else if (field.type === 'customer') {
      const id = textOf(values, 'customerId')
      if (!id || (id === 'new' && !textOf(values, 'customer.fullName'))) return field.label
    } else if (!textOf(values, field.name)) return field.label
  }
  return null
}

/**
 * Cuerpo que se envía a la API. Al crear se omiten los campos vacíos; al editar (con `initial`)
 * solo viajan los que cambiaron, y vaciar un campo lo envía como null.
 */
export function toPayload(fields: CrmField[], values: CrmValues, initial?: CrmValues): Record<string, unknown> {
  const body: Record<string, unknown> = {}
  for (const field of fields) {
    if (field.type === 'lines') {
      const lines = (values[field.name] as CrmLine[] | undefined) ?? []
      body[field.name] = lines.filter((l) => l.productId).map((l) => ({ productId: l.productId, quantity: Number(l.quantity) }))
    } else if (field.type === 'customer') {
      const id = textOf(values, 'customerId')
      if (id === 'new') {
        const customer: Record<string, string> = {}
        for (const key of ['fullName', 'email', 'phone']) if (textOf(values, `customer.${key}`)) customer[key] = textOf(values, `customer.${key}`)
        body.customer = customer
      } else if (id) body.customerId = id
    } else {
      const raw = textOf(values, field.name)
      if (initial && raw === textOf(initial, field.name)) continue
      if (raw) body[field.name] = convert(field, raw)
      // Las listas fijas y los sí/no no admiten quedar vacíos; los demás campos se borran con null.
      else if (initial && !field.options && field.type !== 'boolean') body[field.name] = null
    }
  }
  return body
}
