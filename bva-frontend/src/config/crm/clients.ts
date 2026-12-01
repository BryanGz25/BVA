/** Clientes y prospectos: columnas, formularios y acciones. */
import { crm } from '../../content/es'
import { day, money, moment, options, str, valueLabel, type CrmField, type CrmResource, type CrmRow, type DetailSection } from '../../utils/crm'

const { fields: f, actions: a, detail: d } = crm

const customerFields: CrmField[] = [
  { name: 'fullName', label: f.fullName, type: 'text', required: true },
  { name: 'email', label: f.email, type: 'email' },
  { name: 'phone', label: f.phone, type: 'tel' },
  { name: 'source', label: f.source, type: 'select', options: options(['web', 'whatsapp', 'referral', 'walk_in', 'other']) },
  { name: 'notes', label: f.notes, type: 'textarea' },
]

type History = Record<'leads' | 'appointments' | 'bookings' | 'orders' | 'receivables', CrmRow[]>

function customerSections(data: unknown): DetailSection[] {
  const { customer, history } = data as { customer: CrmRow; history: History }
  const sections: DetailSection[] = [
    { title: d.contact, lines: [str(customer, 'email'), str(customer, 'phone'), str(customer, 'notes')].filter(Boolean) },
    { title: d.leads, lines: history.leads.map((l) => `${day(l.createdAt)} · ${valueLabel(str(l, 'status'))}`) },
    { title: d.appointments, lines: history.appointments.map((c) => `${moment(c.startsAt)} · ${str(c, 'service')} · ${valueLabel(str(c, 'status'), crm.feminineValues)}`) },
    { title: d.bookings, lines: history.bookings.map((b) => `${day(b.checkIn)} – ${day(b.checkOut)} · ${str(b, 'property')}`) },
    { title: d.orders, lines: history.orders.map((o) => `${str(o, 'orderNumber')} · ${money(o.total)} · ${valueLabel(str(o, 'status'))}`) },
    { title: d.receivables, lines: history.receivables.map((r) => `${str(r, 'number')} · ${money(r.amount)} · ${valueLabel(str(r, 'status'), crm.feminineValues)}`) },
  ]
  return sections.filter((s) => s.lines.length > 0)
}

export const customers: CrmResource = {
  key: 'customers',
  path: '/crm/customers',
  search: true,
  statuses: ['active', 'inactive'],
  csv: true,
  title: (r) => str(r, 'fullName'),
  details: (r) => [str(r, 'email'), str(r, 'phone'), valueLabel(str(r, 'source'))],
  badge: (r) => (r.isActive ? { value: 'active', tone: 'ok' } : { value: 'inactive', tone: 'off' }),
  create: { access: 'write', fields: customerFields },
  actions: [
    { id: 'detail', label: a.detail, access: 'read', kind: 'detail', path: (r) => `/crm/customers/${r.id}`, sections: customerSections },
    { id: 'edit', label: a.edit, access: 'write', kind: 'form', method: 'PATCH', prefill: true, path: (r) => `/crm/customers/${r.id}`, fields: customerFields },
    {
      id: 'deactivate', label: a.deactivate, access: 'manage', kind: 'send', method: 'DELETE', confirm: crm.confirms.deactivate,
      path: (r) => `/crm/customers/${r.id}`, when: (r) => Boolean(r.isActive),
    },
  ],
}

const STAGES = ['new', 'contacted', 'qualified', 'won', 'lost']
const leadFields: CrmField[] = [
  { name: 'fullName', label: f.fullName, type: 'text', required: true },
  { name: 'email', label: f.email, type: 'email' },
  { name: 'phone', label: f.phone, type: 'tel' },
  { name: 'source', label: f.source, type: 'select', options: options(['web', 'whatsapp', 'facebook', 'instagram', 'referral', 'other']) },
  { name: 'status', label: f.status, type: 'select', options: options(STAGES) },
  { name: 'estimatedValue', label: f.estimatedValue, type: 'money' },
  { name: 'notes', label: f.notes, type: 'textarea' },
]

export const leads: CrmResource = {
  key: 'leads',
  path: '/crm/leads',
  search: true,
  statuses: STAGES,
  dates: 'instant',
  csv: true,
  title: (r) => str(r, 'fullName'),
  details: (r) => [str(r, 'email'), str(r, 'phone'), r.estimatedValue != null && crm.row.value(money(r.estimatedValue)), day(r.createdAt)],
  badge: (r) => ({ value: str(r, 'status'), tone: r.status === 'won' ? 'ok' : r.status === 'lost' ? 'off' : 'info' }),
  create: { access: 'write', fields: leadFields },
  actions: [
    { id: 'edit', label: a.edit, access: 'write', kind: 'form', method: 'PATCH', prefill: true, path: (r) => `/crm/leads/${r.id}`, fields: leadFields },
    { id: 'convert', label: a.convert, access: 'write', kind: 'send', method: 'POST', path: (r) => `/crm/leads/${r.id}/convert`, when: (r) => !r.customerId },
    { id: 'delete', label: a.delete, access: 'manage', kind: 'send', method: 'DELETE', confirm: crm.confirms.delete, path: (r) => `/crm/leads/${r.id}` },
  ],
}
