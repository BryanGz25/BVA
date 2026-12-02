import { client } from '../content/es'

const TZ = 'America/Costa_Rica'
const DAY = new Intl.DateTimeFormat('es-CR', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: TZ,
})
const DAY_TIME = new Intl.DateTimeFormat('es-CR', {
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
  timeZone: TZ,
})

/** "2026-12-04" o una fecha ISO completa → "4 dic 2026". Las fechas sin hora no se corren de día. */
export function formatDay(value: unknown): string {
  if (typeof value !== 'string' || !value) return '—'
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T12:00:00-06:00`)
    : new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : DAY.format(date).replace('.', '')
}

/** Fecha ISO con hora → "4 dic, 3:00 p. m." (hora de Costa Rica). */
export function formatDayTime(value: unknown): string {
  if (typeof value !== 'string' || !value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '—' : DAY_TIME.format(date).replace('.', '')
}

/** Nombre visible de un valor técnico (whatsapp → WhatsApp, cabin → Cabaña). */
export const labelOf = (value: unknown): string =>
  typeof value === 'string' && value ? (client.labels[value] ?? value) : '—'

/**
 * Estado en español. "cancelled" cambia según lo que describe: una cita o reserva es "Cancelada"
 * y un pedido "Cancelado".
 */
export function statusOf(value: unknown, table: string): string {
  if (typeof value !== 'string') return '—'
  if (value === 'cancelled') return client.cancelled[table] ?? 'Cancelado'
  return client.status[value] ?? value
}
