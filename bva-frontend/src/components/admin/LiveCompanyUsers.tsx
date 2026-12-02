import AdminCard, { Table } from './AdminCard'
import PanelState from '../panel/PanelState'
import { BTN_LINE, Feedback, formatMoment } from './LiveUi'
import { useSupportUsers } from '../../hooks/useAdminSupport'
import type { Id } from '../../services/adminTenantService'
import { adminSupport as text } from '../../content/es'

export default function LiveCompanyUsers({ tenantId }: { tenantId: Id }) {
  const users = useSupportUsers(tenantId)
  return <AdminCard title={text.usersTitle} lead={text.usersLead}>
    <PanelState loading={users.loading} error={users.error} empty={!users.loading && !users.error && !users.data?.users.length} emptyText={text.noUsers} onRetry={users.reload} />
    {!users.loading && !users.error && !!users.data?.users.length && <Table head={[...text.userHead]} rows={users.data.users.map((user) => [user.fullName, user.email, text.roles[user.role], text.statuses[user.status], user.lastLoginAt ? formatMoment(user.lastLoginAt) : text.never, <div key={String(user.id)} className="flex flex-wrap gap-2">
      <button className={BTN_LINE} disabled={users.busy || user.status !== 'active'} onClick={() => users.setPending({ user, action: 'link' })}>{text.sendLink}</button>
      <button className={BTN_LINE} disabled={users.busy} onClick={() => users.setPending({ user, action: user.status === 'active' ? 'disabled' : 'active' })}>{user.status === 'active' ? text.disable : text.activate}</button>
    </div>])} />}
    {users.pending && <div className="my-3 rounded-md border border-edge bg-subtle p-3" role="group" aria-label={text.confirmTitle}>
      <p className="text-sm text-fg">{text.confirm(users.pending.user.email, users.pending.action)}</p>
      <div className="mt-2 flex gap-2">
        <button className={BTN_LINE} disabled={users.busy} onClick={() => void users.confirm()}>{text.confirmTitle}</button>
        <button className={BTN_LINE} disabled={users.busy} onClick={() => users.setPending(null)}>{text.cancel}</button>
      </div>
    </div>}
    <Feedback state={users.state} />
  </AdminCard>
}
