/** Agenda (citas, servicios, profesionales) y turismo (reservas, propiedades). */
import { crm } from '../../content/es'
import { day, money, moment, options, str, valueLabel, type CrmAction, type CrmField, type CrmResource, type CrmRow } from '../../utils/crm'

const { fields: f, actions: a, row } = crm

const activeBadge: CrmResource['badge'] = (r) => (r.isActive ? { value: 'active', tone: 'ok' } : { value: 'inactive', tone: 'off' })
const activeField: CrmField = { name: 'isActive', label: f.isActive, type: 'boolean' }

const staffSource: CrmField = { name: 'staffId', label: f.staffId, type: 'select', source: { path: '/agenda/staff', label: (r) => str(r, 'fullName') } }
const startsAt: CrmField = { name: 'startsAt', label: f.startsAt, type: 'datetime', required: true }
const open = (r: CrmRow) => r.status === 'scheduled' || r.status === 'confirmed'
/** La agendó el bot con aprobación y todavía nadie la aprueba ni la rechaza. */
const awaiting = (r: CrmRow) => r.status === 'scheduled' && Boolean(r.approvalUntil)
const approval = (id: string, label: string, path: string, confirm?: string): CrmAction => ({
  id, label, access: 'write', kind: 'send', method: 'POST', when: awaiting, confirm, path: (r) => `/agenda/appointments/${r.id}/${path}`,
})

const appointmentStep = (id: string, label: string, status: string, when: CrmAction['when']): CrmAction => ({
  id, label, access: 'write', kind: 'send', method: 'PATCH', body: { status }, path: (r) => `/agenda/appointments/${r.id}`, when,
})

export const appointments: CrmResource = {
  labels: crm.feminineValues,
  key: 'appointments',
  path: '/agenda/appointments',
  search: true,
  statuses: ['scheduled', 'confirmed', 'completed', 'cancelled', 'no_show'],
  dates: 'instant',
  csv: true,
  title: (r) => `${moment(r.startsAt)} · ${str(r, 'customer')}`,
  details: (r) => [
    str(r, 'service'), str(r, 'staff'), str(r, 'customerPhone'), money(r.price), str(r, 'notes'),
    awaiting(r) ? row.approvalUntil(moment(r.approvalUntil)) : r.bookedVia === 'whatsapp' ? row.byBot : '',
  ],
  badge: (r) => (awaiting(r)
    ? { value: 'pending_approval', tone: 'warn' }
    : { value: str(r, 'status'), tone: r.status === 'completed' ? 'ok' : open(r) ? 'info' : 'off' }),
  create: {
    access: 'write',
    fields: [
      { name: 'customer', label: crm.customerField.label, type: 'customer', required: true },
      { name: 'serviceId', label: f.serviceId, type: 'select', required: true, source: { path: '/agenda/services', label: (r) => str(r, 'name') } },
      staffSource,
      startsAt,
      { name: 'notes', label: f.notes, type: 'textarea' },
    ],
  },
  actions: [
    approval('approve', a.approveIt, 'approve'),
    approval('reject', a.rejectIt, 'reject', crm.confirms.reject),
    appointmentStep('confirm', a.confirmIt, 'confirmed', (r) => r.status === 'scheduled' && !awaiting(r)),
    appointmentStep('complete', a.complete, 'completed', open),
    appointmentStep('noshow', a.noShow, 'no_show', open),
    {
      id: 'reschedule', label: a.reschedule, access: 'write', kind: 'form', method: 'PATCH', prefill: true, when: open,
      path: (r) => `/agenda/appointments/${r.id}`, fields: [startsAt, staffSource, { name: 'notes', label: f.notes, type: 'textarea' }],
    },
    { id: 'cancel', label: a.cancelIt, access: 'manage', kind: 'send', method: 'POST', confirm: crm.confirms.cancel, when: open, path: (r) => `/agenda/appointments/${r.id}/cancel` },
  ],
}

const serviceFields: CrmField[] = [
  { name: 'name', label: f.name, type: 'text', required: true },
  { name: 'durationMin', label: f.durationMin, type: 'int', required: true },
  { name: 'price', label: f.price, type: 'money', required: true },
  { name: 'description', label: f.description, type: 'textarea' },
]

export const services: CrmResource = {
  key: 'services',
  path: '/agenda/services',
  title: (r) => str(r, 'name'),
  details: (r) => [row.duration(Number(r.durationMin)), money(r.price), str(r, 'description')],
  badge: activeBadge,
  create: { access: 'manage', fields: serviceFields },
  actions: [{ id: 'edit', label: a.edit, access: 'manage', kind: 'form', method: 'PATCH', prefill: true, path: (r) => `/agenda/services/${r.id}`, fields: [...serviceFields, activeField] }],
}

const staffFields: CrmField[] = [
  { name: 'fullName', label: f.fullName, type: 'text', required: true },
  { name: 'specialty', label: f.specialty, type: 'text' },
  // Para que RR. HH. calcule aguinaldo y vacaciones (solo lo ven owner y admin).
  { name: 'monthlySalary', label: f.monthlySalary, type: 'money' },
  { name: 'hiredOn', label: f.hiredOn, type: 'date' },
  { name: 'email', label: f.email, type: 'email' },
  { name: 'phone', label: f.phone, type: 'tel' },
]

export const staff: CrmResource = {
  key: 'staff',
  path: '/agenda/staff',
  title: (r) => str(r, 'fullName'),
  details: (r) => [str(r, 'specialty'), str(r, 'email'), str(r, 'phone')],
  badge: activeBadge,
  create: { access: 'manage', fields: staffFields },
  actions: [{ id: 'edit', label: a.edit, access: 'manage', kind: 'form', method: 'PATCH', prefill: true, path: (r) => `/agenda/staff/${r.id}`, fields: [...staffFields, activeField] }],
}

const stayFields: CrmField[] = [
  { name: 'checkIn', label: f.checkIn, type: 'date', required: true },
  { name: 'checkOut', label: f.checkOut, type: 'date', required: true },
  { name: 'guests', label: f.guests, type: 'int' },
  { name: 'notes', label: f.notes, type: 'textarea' },
]
const live = (r: CrmRow) => r.status !== 'cancelled' && r.status !== 'checked_out'
const bookingStep = (id: string, label: string, status: string, when: CrmAction['when']): CrmAction => ({
  id, label, access: 'write', kind: 'send', method: 'PATCH', body: { status }, path: (r) => `/tourism/bookings/${r.id}`, when,
})

export const bookings: CrmResource = {
  labels: crm.feminineValues,
  key: 'bookings',
  path: '/tourism/bookings',
  statuses: ['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled'],
  dates: 'day',
  csv: true,
  title: (r) => `${str(r, 'property')} · ${str(r, 'customer')}`,
  details: (r) => [`${day(r.checkIn)} – ${day(r.checkOut)}`, row.nights(Number(r.nights)), row.guests(Number(r.guests)), money(r.totalAmount), valueLabel(str(r, 'channel')), str(r, 'notes')],
  badge: (r) => ({ value: str(r, 'status'), tone: r.status === 'cancelled' ? 'off' : r.status === 'pending' ? 'warn' : 'ok' }),
  create: {
    access: 'write',
    fields: [
      { name: 'customer', label: crm.customerField.label, type: 'customer', required: true },
      { name: 'propertyId', label: f.propertyId, type: 'select', required: true, source: { path: '/tourism/properties', label: (r) => str(r, 'name') } },
      { name: 'channel', label: f.channel, type: 'select', options: options(['direct', 'web', 'whatsapp', 'booking', 'airbnb', 'other']) },
      ...stayFields,
    ],
  },
  actions: [
    bookingStep('confirm', a.confirmIt, 'confirmed', (r) => r.status === 'pending'),
    bookingStep('checkin', a.checkIn, 'checked_in', (r) => r.status === 'confirmed'),
    bookingStep('checkout', a.checkOut, 'checked_out', (r) => r.status === 'checked_in'),
    { id: 'edit', label: a.edit, access: 'write', kind: 'form', method: 'PATCH', prefill: true, when: live, path: (r) => `/tourism/bookings/${r.id}`, fields: stayFields },
    { id: 'cancel', label: a.cancelIt, access: 'manage', kind: 'send', method: 'PATCH', body: { status: 'cancelled' }, confirm: crm.confirms.cancel, when: live, path: (r) => `/tourism/bookings/${r.id}` },
  ],
}

const propertyFields: CrmField[] = [
  { name: 'name', label: f.name, type: 'text', required: true },
  { name: 'type', label: f.type, type: 'select', options: options(['room', 'cabin', 'villa', 'apartment', 'tour', 'other']) },
  { name: 'capacity', label: f.capacity, type: 'int', required: true },
  { name: 'basePrice', label: f.basePrice, type: 'money', required: true },
  { name: 'address', label: f.address, type: 'text' },
]

export const properties: CrmResource = {
  key: 'properties',
  path: '/tourism/properties',
  title: (r) => str(r, 'name'),
  details: (r) => [valueLabel(str(r, 'type')), row.capacity(Number(r.capacity)), row.perNight(money(r.basePrice)), str(r, 'address')],
  badge: activeBadge,
  create: { access: 'manage', fields: propertyFields },
  actions: [{ id: 'edit', label: a.edit, access: 'manage', kind: 'form', method: 'PATCH', prefill: true, path: (r) => `/tourism/properties/${r.id}`, fields: [...propertyFields, activeField] }],
}
