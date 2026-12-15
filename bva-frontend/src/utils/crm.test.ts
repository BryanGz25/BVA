import { describe, expect, it } from 'vitest'
import { customers } from '../config/crm/clients'
import { initialValues, listQuery, missingField, NO_FILTERS, percent, toPayload, valueLabel, type CrmField } from './crm'
import { appointments } from '../config/crm/agenda'
import { receivables } from '../config/crm/commerce'
import { actionsFor, canDo } from './crmAccess'
import { crmTabsFor } from './crmTabs'
import { tabsFor } from './tenantPanel'

const fields: CrmField[] = [
  { name: 'customer', label: 'Cliente', type: 'customer', required: true },
  { name: 'price', label: 'Precio', type: 'money', required: true },
  { name: 'notes', label: 'Notas', type: 'textarea' },
]

describe('módulos del panel', () => {
  it('solo muestra las pestañas de los módulos activos; la facturación es del dueño y del administrador', () => {
    expect(crmTabsFor('agent', [])).toEqual([])
    expect(crmTabsFor('viewer', ['appointments'])).toEqual(['agenda'])
    expect(crmTabsFor('owner', ['commerce'])).toEqual(['ventas', 'cobros', 'logistica', 'plan'])
    expect(tabsFor('admin', ['crm'])).toContain('clientes')
    expect(tabsFor('admin', ['crm'])).toContain('plan')
    expect(tabsFor('agent', ['crm'])).not.toContain('plan')
    expect(tabsFor('viewer', ['crm'])).not.toContain('plan')
  })

  it('el visor no tiene acciones de escritura y el agente no elimina', () => {
    const row = { id: 1, isActive: true }
    expect(actionsFor(customers, 'viewer', row).map((a) => a.id)).toEqual(['detail'])
    expect(actionsFor(customers, 'agent', row).map((a) => a.id)).toEqual(['detail', 'edit'])
    expect(actionsFor(customers, 'owner', row).map((a) => a.id)).toContain('deactivate')
    expect(canDo('viewer', 'write')).toBe(false)
  })

  it('la consulta solo lleva los filtros con valor', () => {
    expect(listQuery(NO_FILTERS)).toBe('')
    expect(listQuery({ ...NO_FILTERS, q: ' ana ', status: 'new', page: 2 })).toBe('?q=ana&status=new&page=2')
    expect(listQuery({ ...NO_FILTERS, from: '2026-12-01' }, 'day')).toBe('?from=2026-12-01')
    expect(listQuery({ ...NO_FILTERS, from: '2026-12-01' }, 'instant')).toMatch(/^\?from=2026-1[12]-\d{2}T/)
  })

  it('valida los obligatorios y arma el cuerpo al crear', () => {
    const empty = initialValues(fields)
    expect(missingField(fields, empty)).toBe('Cliente')
    const values = { ...empty, customerId: 'new', 'customer.fullName': 'Ana', price: '1500.5' }
    expect(missingField(fields, values)).toBeNull()
    expect(toPayload(fields, values)).toEqual({ customer: { fullName: 'Ana' }, price: 1500.5 })
  })

  it('al editar solo viaja lo que cambió y vaciar un campo lo borra', () => {
    const edit = fields.slice(1)
    const initial = initialValues(edit, { id: 1, price: '10.00', notes: 'algo' })
    expect(toPayload(edit, initial, initial)).toEqual({})
    expect(toPayload(edit, { ...initial, notes: '' }, initial)).toEqual({ notes: null })
  })
})

describe('valueLabel', () => {
  it('usa el femenino en citas, reservas y cuentas por cobrar', () => {
    expect(valueLabel('cancelled', appointments.labels)).toBe('Anulada')
    expect(valueLabel('paid', receivables.labels)).toBe('Pagada')
    expect(valueLabel('cancelled')).toBe('Anulado')
  })
})

describe('percent', () => {
  it('usa coma decimal como el resto del panel', () => {
    expect(percent(8.3)).toBe('8,3 %')
  })
})

describe('citas por aprobar (las agendó el bot)', () => {
  const pending = { id: 9, status: 'scheduled', approvalUntil: '2027-01-11T18:00:00.000Z', bookedVia: 'whatsapp' }
  it('se distinguen y se aprueban o rechazan, en vez de confirmarse', () => {
    expect(appointments.badge?.(pending)).toEqual({ value: 'pending_approval', tone: 'warn' })
    expect(valueLabel('pending_approval', appointments.labels)).toBe('Por aprobar')
    const ids = actionsFor(appointments, 'agent', pending).map((a) => a.id)
    expect(ids).toEqual(expect.arrayContaining(['approve', 'reject']))
    expect(ids).not.toContain('confirm')
  })
  it('una cita normal no ofrece aprobar ni rechazar', () => {
    const ids = actionsFor(appointments, 'agent', { id: 3, status: 'scheduled', approvalUntil: null }).map((a) => a.id)
    expect(ids).toContain('confirm')
    expect(ids).not.toContain('approve')
  })
})
