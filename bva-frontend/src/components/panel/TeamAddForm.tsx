import AdminCard from '../admin/AdminCard'
import SubmitRow from '../ui/SubmitRow'
import TextInput from '../ui/TextInput'
import TeamAreaSelect from './TeamAreaSelect'
import type { usePanelTeam } from '../../hooks/usePanelData'
import { panel } from '../../content/es'
import type { TenantRole } from '../../services/tenantPanelService'

const { team: text } = panel

/** Alta de una persona nueva con su rol y área. */
export default function TeamAddForm({ team, roles }: { team: ReturnType<typeof usePanelTeam>; roles: TenantRole[] }) {
  const { form, change, submit, state } = team
  return (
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
        <TeamAreaSelect id="team-area" value={form.area} onChange={(area) => change('area', area || 'general')} />
        <fieldset className="m-0 flex flex-col gap-2 border-0 p-0 sm:col-span-2">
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
        <SubmitRow state={state} label={text.submit} sendingLabel={text.sending} className="sm:col-span-2" />
      </form>
    </AdminCard>
  )
}
