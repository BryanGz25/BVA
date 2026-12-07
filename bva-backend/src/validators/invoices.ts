/** Esquema del evento de factura que envía n8n (XML de Hacienda o PDF con texto extraído). */
import type { FieldRule } from '../middlewares/validateRequest.js'
import { RECEIVED_INVOICE_STATUSES, type ReceivedInvoiceStatus } from '../models/platformContent.js'
import { HttpError } from '../utils/httpError.js'
import { oneOf } from '../utils/validate.js'
import { pageSchema, queryOneOf } from './common.js'

const invalid = () => new HttpError(400, 'Datos de factura inválidos')
const bounded = (value: unknown, max: number): value is string => typeof value === 'string' && value.trim().length > 0 && value.length <= max

type InvoiceData = {
  format: 'xml' | 'pdf'
  issuer: string | null
  taxId: string | null
  number: string | null
  date: string | null
  total: string | null
  currency: string | null
  text?: string
}

/** Del PDF pueden faltar datos (null); del XML no. */
const invoiceData: FieldRule<InvoiceData> = (value) => {
  if (!value || Array.isArray(value) || typeof value !== 'object') throw invalid()
  const d = value as Record<string, unknown>
  if (d.format !== 'xml' && d.format !== 'pdf') throw invalid()
  const pdf = d.format === 'pdf'
  for (const [key, max] of [['issuer', 200], ['taxId', 20], ['number', 50], ['date', 40], ['currency', 3]] as const) {
    if (!(pdf && d[key] === null) && !bounded(d[key], max)) throw invalid()
  }
  if (d.total !== null || !pdf) {
    if (typeof d.total !== 'string' || !/^\d{1,15}(\.\d{1,5})?$/.test(d.total)) throw invalid()
  }
  if (d.currency !== null && !/^[A-Z]{3}$/.test(String(d.currency))) throw invalid()
  if (d.date !== null && !Number.isFinite(Date.parse(String(d.date)))) throw invalid()
  if (pdf && !bounded(d.text, 50_000)) throw invalid()
  return {
    format: d.format,
    issuer: (d.issuer as string | null) ?? null,
    taxId: (d.taxId as string | null) ?? null,
    number: (d.number as string | null) ?? null,
    date: (d.date as string | null) ?? null,
    total: (d.total as string | null) ?? null,
    currency: (d.currency as string | null) ?? null,
    ...(pdf ? { text: d.text as string } : {}),
  }
}

/** POST /webhooks/n8n/facturas { id, event: 'invoice.received', at, data } */
export const invoiceEventSchema = {
  id: ((value) => {
    if (!bounded(value, 64)) throw invalid()
    return value
  }) satisfies FieldRule<string>,
  event: ((value) => {
    if (value !== 'invoice.received') throw invalid()
    return value
  }) satisfies FieldRule<'invoice.received'>,
  at: ((value) => {
    if (!bounded(value, 40) || !Number.isFinite(Date.parse(value))) throw invalid()
    return value
  }) satisfies FieldRule<string>,
  data: invoiceData,
}

/* ───────────── Revisión de facturas recibidas (super administrador) ───────────── */

/** GET /platform/invoices?status=pending&page= */
export const receivedInvoiceListSchema = { ...pageSchema, status: queryOneOf(RECEIVED_INVOICE_STATUSES, 'Estado') }
/** PATCH /platform/invoices/:id { status } */
export const invoiceReviewSchema = {
  status: ((value) => oneOf(value, RECEIVED_INVOICE_STATUSES, 'Estado')) satisfies FieldRule<ReceivedInvoiceStatus>,
}
