import type { Request, Response } from 'express'
import { AuditLog } from '../models/security.js'
import { auditContext } from './audit.js'

export type CsvColumn<T> = { label: string; value: (row: T) => unknown }

const CSV_DATE = new Intl.DateTimeFormat('es-CR', {
  timeZone: 'America/Costa_Rica', day: '2-digit', month: '2-digit', year: 'numeric',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})

export function formatCsvDate(value: Date): string {
  const parts = CSV_DATE.formatToParts(value)
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value
  return `${part('day')}/${part('month')}/${part('year')} ${part('hour')}:${part('minute')}`
}

export const csvLabels: Record<string, string> = {
  web: 'Sitio web', whatsapp: 'WhatsApp', facebook: 'Facebook', instagram: 'Instagram',
  referral: 'Referencia', walk_in: 'Visita presencial', other: 'Otro',
  new: 'Nuevo', contacted: 'Contactado', qualified: 'Calificado', won: 'Ganado', lost: 'Perdido',
  pending: 'Pendiente', paid: 'Pagado', shipped: 'Enviado', delivered: 'Entregado', cancelled: 'Cancelado', refunded: 'Reembolsado',
  scheduled: 'Programada', confirmed: 'Confirmado', completed: 'Completada', no_show: 'No se presentó',
  assigned: 'Asignado', in_route: 'En ruta', failed: 'Fallido',
  open: 'Abierta', partial: 'Pago parcial', overdue: 'Vencida',
  checked_in: 'Ingreso registrado', checked_out: 'Salida registrada',
  direct: 'Directo', booking: 'Booking.com', airbnb: 'Airbnb',
  sinpe: 'SINPE', card: 'Tarjeta', cash: 'Efectivo', transfer: 'Transferencia',
}

export const csvLabel = (value: string | null): string | null =>
  value === null ? null : Object.hasOwn(csvLabels, value) ? csvLabels[value] : value

/**
 * Una celda de CSV segura. Excel y Sheets ejecutan como fórmula lo que empieza con = + - @
 * (o tabulador y retorno): se antepone un apóstrofo para que quede como texto.
 */
export function csvCell(value: unknown): string {
  if (value === null || value === undefined) return '""'
  let text = value instanceof Date ? formatCsvDate(value) : String(value)
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value) && Number.isFinite(Date.parse(value))) text = formatCsvDate(new Date(value))
  else if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) text = value.split('-').reverse().join('/')
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return `"${text.replace(/"/g, '""')}"`
}

export function toCsv<T>(columns: CsvColumn<T>[], rows: T[]): string {
  const lines = [columns.map((c) => csvCell(c.label)).join(',')]
  for (const row of rows) lines.push(columns.map((c) => csvCell(c.value(row))).join(','))
  return lines.join('\r\n')
}

/**
 * Envía el CSV como descarga (con BOM para que Excel respete las tildes) y deja la exportación
 * en la bitácora: sacar datos de la plataforma es una acción sensible.
 */
export async function sendCsv<T>(req: Request, res: Response, name: string, columns: CsvColumn<T>[], rows: T[]): Promise<void> {
  const tenantId = req.user?.tenantId ?? null
  await AuditLog.record(auditContext(req), { action: 'crm.export', tenantId, entityType: name, metadata: { rows: rows.length } })
  const day = new Date().toISOString().slice(0, 10)
  res.set('Content-Type', 'text/csv; charset=utf-8')
  res.set('Content-Disposition', `attachment; filename="${name}-${day}.csv"`)
  res.send(`﻿${toCsv(columns, rows)}`)
}
