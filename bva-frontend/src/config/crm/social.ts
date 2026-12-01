/** Redes sociales: borradores, aprobación y calendario. */
import { crm } from '../../content/es'
import { moment, options, str, valueLabel, type CrmField, type CrmResource } from '../../utils/crm'

const { fields: f, actions: a } = crm

const postFields: CrmField[] = [
  { name: 'network', label: f.network, type: 'select', required: true, options: options(['facebook', 'instagram', 'tiktok', 'linkedin']) },
  { name: 'title', label: f.postTitle, type: 'text', required: true },
  { name: 'body', label: f.postBody, type: 'textarea', required: true },
  { name: 'mediaUrl', label: f.mediaUrl, type: 'text' },
]

const editable = ['draft', 'rejected']
const path = (id: string | number) => `/social-posts/${id}`

export const socialPosts: CrmResource = {
  key: 'socialPosts',
  path: '/social-posts',
  search: true,
  statuses: ['draft', 'in_review', 'approved', 'rejected'],
  dates: 'instant',
  title: (r) => str(r, 'title'),
  details: (r) => [
    valueLabel(str(r, 'network')),
    r.scheduledFor ? crm.row.scheduled(moment(r.scheduledFor)) : null,
    str(r, 'author'),
    str(r, 'body'),
    r.reviewNote ? crm.row.reviewNote(str(r, 'reviewNote')) : null,
  ],
  badge: (r) => ({ value: str(r, 'status'), tone: r.status === 'approved' ? 'ok' : r.status === 'rejected' ? 'warn' : r.status === 'draft' ? 'off' : 'info' }),
  create: { access: 'write', fields: postFields },
  actions: [
    { id: 'edit', label: a.edit, access: 'write', kind: 'form', method: 'PATCH', prefill: true, path: (r) => path(r.id), fields: postFields, when: (r) => editable.includes(str(r, 'status')) },
    { id: 'submit', label: a.submit, access: 'write', kind: 'send', method: 'POST', path: (r) => `${path(r.id)}/submit`, when: (r) => editable.includes(str(r, 'status')) },
    {
      id: 'approve', label: a.approve, access: 'manage', kind: 'form', method: 'POST', body: { decision: 'approve' }, path: (r) => `${path(r.id)}/approve`,
      fields: [{ name: 'scheduledFor', label: f.publishAt, type: 'datetime' }], when: (r) => r.status !== 'rejected',
    },
    {
      id: 'reject', label: a.reject, access: 'manage', kind: 'form', method: 'POST', body: { decision: 'reject' }, path: (r) => `${path(r.id)}/approve`,
      fields: [{ name: 'note', label: f.reviewNote, type: 'textarea' }], when: (r) => r.status === 'in_review' || r.status === 'approved',
    },
    { id: 'delete', label: a.delete, access: 'manage', kind: 'send', method: 'DELETE', confirm: crm.confirms.deletePost, path: (r) => path(r.id) },
  ],
}
