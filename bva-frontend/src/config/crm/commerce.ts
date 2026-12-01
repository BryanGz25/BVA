/** Comercio: pedidos, productos e inventario, y cuentas por cobrar. */
import { crm } from '../../content/es'
import { day, money, moment, options, str, valueLabel, type CrmAction, type CrmField, type CrmResource, type CrmRow, type DetailSection } from '../../utils/crm'

const { fields: f, actions: a, row, detail: d } = crm

const payment: CrmField = { name: 'paymentMethod', label: f.paymentMethod, type: 'select', options: options(['sinpe', 'card', 'cash', 'transfer', 'other']) }

const orderSections = (data: unknown): DetailSection[] => [
  {
    title: d.lines,
    lines: (data as { items: CrmRow[] }).items.map((i) => `${str(i, 'quantity')} × ${str(i, 'name')} (${money(i.unitPrice)}) = ${money(i.lineTotal)}`),
  },
]

const orderStep = (id: string, label: string, status: string, from: string[], extra: Partial<{ access: 'manage'; confirm: string }> = {}): CrmAction => ({
  id, label, access: extra.access ?? 'write', kind: 'send', method: 'PATCH', body: { status }, confirm: extra.confirm,
  path: (r) => `/commerce/orders/${r.id}`, when: (r) => from.includes(str(r, 'status')),
})

export const orders: CrmResource = {
  key: 'orders',
  path: '/commerce/orders',
  search: true,
  statuses: ['pending', 'paid', 'shipped', 'delivered', 'cancelled', 'refunded'],
  dates: 'instant',
  csv: true,
  title: (r) => `${str(r, 'orderNumber')} · ${str(r, 'customer')}`,
  details: (r) => [money(r.total), moment(r.createdAt), r.paymentMethod ? valueLabel(str(r, 'paymentMethod')) : null],
  badge: (r) => ({ value: str(r, 'status'), tone: r.status === 'pending' ? 'warn' : r.status === 'cancelled' || r.status === 'refunded' ? 'off' : 'ok' }),
  create: {
    access: 'write',
    fields: [
      { name: 'customer', label: crm.customerField.label, type: 'customer', required: true },
      { name: 'items', label: crm.lines.label, type: 'lines', required: true },
      { name: 'taxRate', label: f.taxRate, type: 'select', numeric: true, options: [13, 4, 2, 1, 0].map((n) => ({ value: String(n), label: `${n} %` })) },
      payment,
    ],
  },
  actions: [
    { id: 'lines', label: a.lines, access: 'read', kind: 'detail', path: (r) => `/commerce/orders/${r.id}`, sections: orderSections },
    {
      id: 'pay', label: a.pay, access: 'write', kind: 'form', method: 'PATCH', body: { status: 'paid' }, path: (r) => `/commerce/orders/${r.id}`,
      fields: [{ ...payment, required: true }], when: (r) => r.status === 'pending',
    },
    orderStep('ship', a.ship, 'shipped', ['paid']),
    orderStep('deliver', a.deliver, 'delivered', ['paid', 'shipped']),
    orderStep('cancel', a.cancelIt, 'cancelled', ['pending', 'paid'], { access: 'manage', confirm: crm.confirms.cancelOrder }),
    orderStep('refund', a.refund, 'refunded', ['paid', 'shipped', 'delivered'], { access: 'manage', confirm: crm.confirms.refund }),
  ],
}

const productFields: CrmField[] = [
  { name: 'sku', label: f.sku, type: 'text', required: true },
  { name: 'name', label: f.name, type: 'text', required: true },
  { name: 'price', label: f.price, type: 'money', required: true },
  { name: 'description', label: f.description, type: 'textarea' },
]

const movementSections = (data: unknown): DetailSection[] => [
  {
    title: d.movements,
    lines: (data as { items: CrmRow[] }).items.map((m) => `${moment(m.createdAt)} · ${valueLabel(str(m, 'reason'))} · ${Number(m.changeQty) > 0 ? '+' : ''}${str(m, 'changeQty')} → ${str(m, 'stockAfter')}`),
  },
]

export const products: CrmResource = {
  key: 'products',
  path: '/commerce/products',
  search: true,
  statuses: ['active', 'inactive', 'low'],
  csv: true,
  title: (r) => str(r, 'name'),
  details: (r) => [str(r, 'sku'), money(r.price), row.stock(Number(r.stock))],
  badge: (r) => (!r.isActive ? { value: 'inactive', tone: 'off' } : Number(r.stock) <= 5 ? { value: 'low', tone: 'warn' } : { value: 'active', tone: 'ok' }),
  create: { access: 'manage', fields: [...productFields, { name: 'stock', label: f.stock, type: 'int' }] },
  actions: [
    {
      id: 'stock', label: a.stock, access: 'write', kind: 'form', method: 'POST', path: (r) => `/commerce/products/${r.id}/stock`,
      fields: [
        { name: 'changeQty', label: f.changeQty, type: 'int', required: true },
        { name: 'reason', label: f.reason, type: 'select', required: true, options: options(['purchase', 'return', 'adjustment', 'damage']) },
        { name: 'note', label: f.note, type: 'text' },
      ],
    },
    { id: 'movements', label: a.movements, access: 'read', kind: 'detail', path: (r) => `/commerce/products/${r.id}/movements`, sections: movementSections },
    {
      id: 'edit', label: a.edit, access: 'manage', kind: 'form', method: 'PATCH', prefill: true, path: (r) => `/commerce/products/${r.id}`,
      fields: [...productFields, { name: 'isActive', label: f.isActive, type: 'boolean' }],
    },
  ],
}

const owes = (r: CrmRow) => r.status === 'open' || r.status === 'partial'

export const receivables: CrmResource = {
  labels: crm.feminineValues,
  key: 'receivables',
  path: '/receivables',
  search: true,
  statuses: ['open', 'partial', 'overdue', 'paid', 'cancelled'],
  dates: 'day',
  csv: true,
  title: (r) => `${str(r, 'number')} · ${str(r, 'customer')}`,
  details: (r) => [money(r.amount), row.balance(money(r.balance)), row.due(day(r.dueDate))],
  badge: (r) => (r.overdue ? { value: 'overdue', tone: 'warn' } : { value: str(r, 'status'), tone: r.status === 'paid' ? 'ok' : r.status === 'cancelled' ? 'off' : 'info' }),
  create: {
    access: 'write',
    fields: [
      { name: 'customer', label: crm.customerField.label, type: 'customer', required: true },
      { name: 'number', label: f.number, type: 'text', required: true },
      { name: 'issuedAt', label: f.issuedAt, type: 'date', required: true },
      { name: 'dueDate', label: f.dueDate, type: 'date', required: true },
      { name: 'amount', label: f.amount, type: 'money', required: true },
    ],
  },
  actions: [
    {
      id: 'payment', label: a.payment, access: 'write', kind: 'form', method: 'POST', when: owes, path: (r) => `/receivables/${r.id}/payments`,
      fields: [{ name: 'amount', label: f.payment, type: 'money', required: true }],
    },
    { id: 'cancel', label: a.cancelIt, access: 'manage', kind: 'send', method: 'POST', confirm: crm.confirms.cancel, when: owes, path: (r) => `/receivables/${r.id}/cancel` },
  ],
}
