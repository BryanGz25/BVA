import { crm, wahaRulesText as t } from '../../content/es'
import { str, type CrmResource, type CrmField } from '../../utils/crm'

const fields: CrmField[] = [
  { name: 'contains', label: t.keyword, type: 'text', required: true },
  { name: 'reply', label: t.reply, type: 'textarea', required: true },
]
export const wahaRules: CrmResource = {
  key: 'wahaRules', path: '/waha/rules',
  title: (row) => str(row, 'contains'), details: (row) => [str(row, 'reply')],
  create: { access: 'manage', fields },
  actions: [
    { id: 'edit', label: crm.actions.edit, access: 'manage', kind: 'form', method: 'PATCH', prefill: true, full: true, path: (r) => `/waha/rules/${r.id}`, fields },
    { id: 'delete', label: crm.actions.delete, access: 'manage', kind: 'send', method: 'DELETE', path: (r) => `/waha/rules/${r.id}`, confirm: t.remove },
  ],
}
