import type { ReactNode } from 'react'
import { Badge } from '../admin/AdminCard'
import { client } from '../../content/es'
import type { ModuleKey, Row } from '../../services/clientService'
import { formatDay, formatDayTime, labelOf, statusOf } from '../../utils/clientFormat'
import { formatColones } from '../../utils/pricing'

export type TableKey = keyof typeof client.tables

const money = (v: Row[string]) => (
  <span className="font-semibold whitespace-nowrap">{formatColones(Number(v ?? 0))}</span>
)
const name = (v: Row[string]) => <span className="font-semibold">{String(v ?? '—')}</span>
const nowrap = (text: string) => <span className="whitespace-nowrap">{text}</span>
const status = (table: TableKey) => (v: Row[string]) => <Badge>{statusOf(v, table)}</Badge>

/** Qué tablas tiene cada módulo, en el orden en que se muestran. */
export const MODULE_TABLES: Record<ModuleKey, TableKey[]> = {
  crm: ['leads', 'customers'],
  appointments: ['appointments'],
  tourism: ['bookings', 'properties'],
  commerce: ['orders', 'products'],
  campaigns: ['campaigns'],
  ai_agents: ['agents'],
}

/** Celdas de cada fila, en el mismo orden que los encabezados de content/es.ts (client.tables). */
export const ROW_CELLS: Record<TableKey, (r: Row) => ReactNode[]> = {
  leads: (r) => [
    name(r.fullName),
    labelOf(r.source),
    r.estimatedValue === null ? '—' : money(r.estimatedValue),
    status('leads')(r.status),
    nowrap(formatDay(r.createdAt)),
  ],
  customers: (r) => [
    name(r.fullName),
    String(r.email ?? '—'),
    String(r.phone ?? '—'),
    labelOf(r.source),
    nowrap(formatDay(r.createdAt)),
  ],
  appointments: (r) => [
    nowrap(formatDayTime(r.startsAt)),
    name(r.customer),
    String(r.service ?? '—'),
    String(r.staff ?? '—'),
    money(r.price),
    status('appointments')(r.status),
  ],
  bookings: (r) => [
    name(r.property),
    String(r.customer ?? '—'),
    nowrap(formatDay(r.checkIn)),
    nowrap(formatDay(r.checkOut)),
    String(r.guests ?? '—'),
    labelOf(r.channel),
    money(r.totalAmount),
    status('bookings')(r.status),
  ],
  properties: (r) => [name(r.name), labelOf(r.type), String(r.capacity), money(r.basePrice)],
  orders: (r) => [
    name(r.orderNumber),
    String(r.customer ?? '—'),
    labelOf(r.paymentMethod),
    money(r.total),
    nowrap(formatDay(r.createdAt)),
    status('orders')(r.status),
  ],
  products: (r) => [
    String(r.sku),
    name(r.name),
    money(r.price),
    <span key="s" className="flex items-center gap-2 whitespace-nowrap">
      {String(r.stock)}
      {r.lowStock === true && <Badge>{client.lowStock}</Badge>}
    </span>,
  ],
  campaigns: (r) => [
    name(r.title),
    labelOf(r.kind),
    r.discountPercent ? `${r.discountPercent} %` : '—',
    nowrap(formatDay(r.startsAt)),
    nowrap(formatDay(r.endsAt)),
    status('campaigns')(r.status),
  ],
  agents: (r) => [
    name(r.name),
    <span key="d" className="text-dim">
      {String(r.description ?? '—')}
    </span>,
    labelOf(r.provider),
    String(r.model ?? '—'),
    status('agents')(r.status),
  ],
}
