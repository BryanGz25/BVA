import type { Request, Response } from 'express'
import { AuditLog } from '../models/security.js'
import { auditContext } from './audit.js'

export type CsvColumn<T> = { label: string; value: (row: T) => unknown }

/**
 * Una celda de CSV segura. Excel y Sheets ejecutan como fórmula lo que empieza con = + - @
 * (o tabulador y retorno): se antepone un apóstrofo para que quede como texto.
 */
export function csvCell(value: unknown): string {
  if (value === null || value === undefined) return '""'
  let text = value instanceof Date ? value.toISOString() : String(value)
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
