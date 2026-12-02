/** Logística: despachos, camiones y conductores. */
import { crm, logisticsRoute } from '../../content/es'
import { day, moment, options, str, type CrmAction, type CrmField, type CrmResource } from '../../utils/crm'

const { fields: f, actions: a, row } = crm

const dispatchFields: CrmField[] = [
  { name: 'reference', label: f.reference, type: 'text', required: true },
  { name: 'destination', label: f.destination, type: 'text', required: true },
  { name: 'zone', label: f.zone, type: 'text' },
  { name: 'scheduledFor', label: f.scheduledFor, type: 'datetime', required: true },
  { name: 'weightKg', label: f.weightKg, type: 'int' },
  { name: 'vehicleId', label: f.vehicleId, type: 'select', source: { path: '/logistics/vehicles', label: (r) => `${str(r, 'plate')} · ${str(r, 'name')}` } },
  { name: 'driverId', label: f.driverId, type: 'select', source: { path: '/logistics/drivers', label: (r) => str(r, 'fullName') } },
  { name: 'notes', label: f.notes, type: 'textarea' },
]

const step = (id: string, label: string, status: string, from: string[]): CrmAction => ({
  id, label, access: 'write', kind: 'send', method: 'PATCH', body: { status },
  path: (r) => `/logistics/dispatches/${r.id}`, when: (r) => from.includes(str(r, 'status')),
})

export const dispatches: CrmResource = {
  key: 'dispatches',
  path: '/logistics/dispatches',
  search: true,
  statuses: ['pending', 'assigned', 'in_route', 'delivered', 'failed', 'cancelled'],
  dates: 'instant',
  csv: true,
  title: (r) => `${str(r, 'reference')} · ${str(r, 'destination') || str(r, 'zone')}`,
  details: (r) => [moment(r.scheduledFor), str(r, 'zone'), str(r, 'vehicle'), str(r, 'driver'), r.weightKg ? row.kg(Number(r.weightKg)) : null, str(r, 'notes')],
  badge: (r) => ({ value: str(r, 'status'), tone: r.status === 'delivered' ? 'ok' : r.status === 'failed' ? 'warn' : r.status === 'cancelled' ? 'off' : 'info' }),
  create: { access: 'write', fields: dispatchFields },
  actions: [
    { id: 'assign', label: logisticsRoute.assignedTo, access: 'manage', kind: 'form', method: 'PATCH', prefill: true, path: (r) => `/logistics/dispatches/${r.id}`, fields: [{ name: 'assignedTo', label: logisticsRoute.assignedTo, type: 'select', source: { path: '/logistics/assignees', label: (r) => str(r, 'fullName') } }], when: (r) => !['delivered', 'cancelled'].includes(str(r, 'status')) },
    step('depart', a.depart, 'in_route', ['assigned']),
    step('deliver', a.deliver, 'delivered', ['in_route']),
    step('failed', a.failed, 'failed', ['in_route']),
    step('retry', a.retry, 'pending', ['failed']),
    {
      id: 'edit', label: a.edit, access: 'write', kind: 'form', method: 'PATCH', prefill: true, path: (r) => `/logistics/dispatches/${r.id}`,
      fields: dispatchFields, when: (r) => r.status === 'pending' || r.status === 'assigned',
    },
    {
      id: 'cancel', label: a.cancelIt, access: 'manage', kind: 'send', method: 'PATCH', body: { status: 'cancelled' }, confirm: crm.confirms.cancel,
      path: (r) => `/logistics/dispatches/${r.id}`, when: (r) => ['pending', 'assigned', 'failed'].includes(str(r, 'status')),
    },
  ],
}

const vehicleStatus: CrmField = { name: 'status', label: f.status, type: 'select', options: options(['available', 'in_route', 'maintenance', 'inactive']) }
const vehicleFields: CrmField[] = [
  { name: 'plate', label: f.plate, type: 'text', required: true },
  { name: 'name', label: f.name, type: 'text', required: true },
  { name: 'capacityKg', label: f.capacityKg, type: 'int' },
]

export const vehicles: CrmResource = {
  key: 'vehicles',
  path: '/logistics/vehicles',
  title: (r) => `${str(r, 'plate')} · ${str(r, 'name')}`,
  details: (r) => [r.capacityKg ? row.kg(Number(r.capacityKg)) : null],
  badge: (r) => ({ value: str(r, 'status'), tone: r.status === 'available' ? 'ok' : r.status === 'inactive' ? 'off' : 'info' }),
  create: { access: 'manage', fields: vehicleFields },
  actions: [
    { id: 'delete', label: logisticsRoute.remove, access: 'manage', kind: 'send', method: 'DELETE', confirm: logisticsRoute.confirm, path: (r) => `/logistics/vehicles/${r.id}` },
    { id: 'status', label: a.changeStatus, access: 'write', kind: 'form', method: 'PATCH', prefill: true, path: (r) => `/logistics/vehicles/${r.id}`, fields: [vehicleStatus] },
    { id: 'edit', label: a.edit, access: 'manage', kind: 'form', method: 'PATCH', prefill: true, path: (r) => `/logistics/vehicles/${r.id}`, fields: vehicleFields },
  ],
}

const driverStatus: CrmField = { name: 'status', label: f.status, type: 'select', options: options(['available', 'on_duty', 'off', 'inactive']) }
const driverFields: CrmField[] = [
  { name: 'fullName', label: f.fullName, type: 'text', required: true },
  { name: 'phone', label: f.phone, type: 'tel' },
  { name: 'licenseExpiresAt', label: f.licenseExpiresAt, type: 'date' },
]

export const drivers: CrmResource = {
  key: 'drivers',
  path: '/logistics/drivers',
  title: (r) => str(r, 'fullName'),
  details: (r) => [str(r, 'phone'), r.licenseExpiresAt ? row.license(day(r.licenseExpiresAt)) : null],
  badge: (r) => ({ value: str(r, 'status'), tone: r.status === 'available' ? 'ok' : r.status === 'inactive' ? 'off' : 'info' }),
  create: { access: 'manage', fields: driverFields },
  actions: [
    { id: 'delete', label: logisticsRoute.remove, access: 'manage', kind: 'send', method: 'DELETE', confirm: logisticsRoute.confirm, path: (r) => `/logistics/drivers/${r.id}` },
    { id: 'status', label: a.changeStatus, access: 'write', kind: 'form', method: 'PATCH', prefill: true, path: (r) => `/logistics/drivers/${r.id}`, fields: [driverStatus] },
    { id: 'edit', label: a.edit, access: 'manage', kind: 'form', method: 'PATCH', prefill: true, path: (r) => `/logistics/drivers/${r.id}`, fields: driverFields },
  ],
}

