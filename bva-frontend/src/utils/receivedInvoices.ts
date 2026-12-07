/** Monto de una factura en su moneda (CRC, USD…). Sin monto o con moneda rara, un texto legible. */
export function invoiceTotal(total: string | null, currency: string | null, missing: string): string {
  if (total === null) return missing
  const value = Number(total)
  if (!Number.isFinite(value)) return missing
  try {
    return new Intl.NumberFormat('es-CR', { style: 'currency', currency: currency ?? 'CRC', maximumFractionDigits: 2 }).format(value)
  } catch {
    // Un código de moneda que Intl no conoce: el número y el código tal cual.
    return `${value.toLocaleString('es-CR', { maximumFractionDigits: 2 })} ${currency ?? ''}`.trim()
  }
}

/** Fecha del documento (Hacienda la manda con hora y zona): solo el día, o el texto original. */
export function invoiceDay(issuedAt: string | null, missing: string): string {
  if (!issuedAt) return missing
  const date = new Date(issuedAt)
  if (Number.isNaN(date.getTime())) return issuedAt
  return new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'America/Costa_Rica' }).format(date)
}
