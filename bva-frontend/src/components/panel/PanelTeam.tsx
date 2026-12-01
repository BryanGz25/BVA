import AdminCard from '../admin/AdminCard'
import Button from '../ui/Button'
import TextInput from '../ui/TextInput'
import StatusMessage from '../ui/StatusMessage'
import PanelState from './PanelState'
import { usePanelTeam } from '../../hooks/usePanelData'
import { creatableRoles } from '../../utils/tenantPanel'
import { panel } from '../../content/es'
import type { TenantRole } from '../../services/tenantPanelService'

const { team: text } = panel
const DATE = new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'short', year: 'numeric' })

/** Equipo de la empresa: quién entra al panel y con qué rol, y alta de una persona nueva. */
export default function PanelTeam({ role }: { role: TenantRole }) {
  const { users, form, change, submit, state } = usePanelTeam(true)
  const list = users.data ?? []
  const roles = creatableRoles(role)
  return (
    <div className="grid gap-6">
      <AdminCard title={text.title} lead={text.lead}>
        <PanelState loading={users.loading} error={users.error} empty={false} emptyText="" onRetry={users.reload} />
        {!users.loading && !users.error && (
          <ul className="m-0 grid list-none gap-2 p-0">
            {list.map((u) => (
              <li key={u.id} className="grid gap-1 rounded-md border border-line p-3 text-sm sm:grid-cols-[1fr_1fr_auto_auto] sm:items-center sm:gap-4">
                <span className="font-semibold break-words">{u.fullName}</span>
                <span className="break-all text-muted">{u.email}</span>
                <span className="rounded-full bg-mist px-2.5 py-0.5 text-xs font-semibold">{panel.roles[u.role]}</span>
                <span className="text-xs text-muted">
                  {text.userStatus[u.status]} · {u.lastLoginAt ? DATE.format(new Date(u.lastLoginAt)) : text.never}
                </span>
              </li>
            ))}
          </ul>
        )}
      </AdminCard>

      <AdminCard title={text.addTitle}>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            void submit()
          }}
          className="grid gap-4 sm:grid-cols-2"
        >
          <TextInput id="team-name" name="fullName" label={text.fullName} autoComplete="off" value={form.fullName} onChange={(e) => change('fullName', e.target.value)} />
          <TextInput id="team-email" name="email" type="email" label={text.email} autoComplete="off" value={form.email} onChange={(e) => change('email', e.target.value)} />
          <TextInput id="team-password" name="password" type="password" label={text.password} autoComplete="new-password" value={form.password} onChange={(e) => change('password', e.target.value)} />
          <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
            <legend className="mb-1 text-sm font-semibold">{text.role}</legend>
            {roles.map((r) => (
              <label key={r} className="flex cursor-pointer items-start gap-2 text-sm">
                <input type="radio" name="role" value={r} checked={form.role === r} onChange={() => change('role', r)} className="mt-1" />
                <span>
                  <span className="font-semibold">{panel.roles[r]}</span> · <span className="text-muted">{text.roleHelp[r]}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
            <Button type="submit" disabled={state.status === 'sending'}>{state.status === 'sending' ? text.sending : text.submit}</Button>
            <StatusMessage tone={state.status === 'ok' ? 'ok' : state.status === 'error' ? 'error' : 'neutral'}>{state.message}</StatusMessage>
          </div>
        </form>
      </AdminCard>
    </div>
  )
}
