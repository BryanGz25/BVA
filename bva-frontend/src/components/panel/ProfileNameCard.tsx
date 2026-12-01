import AdminCard from '../admin/AdminCard'
import SubmitRow from '../ui/SubmitRow'
import TextInput from '../ui/TextInput'
import { useProfileName } from '../../hooks/useProfile'
import { account, panel } from '../../content/es'
import type { TenantUser } from '../../services/tenantPanelService'

const { profile: text } = account

/** Datos propios: correo y rol de solo lectura; el nombre se puede editar. */
export default function ProfileNameCard({ user, onSaved }: { user: TenantUser; onSaved: (user: TenantUser) => void }) {
  const form = useProfileName(user, onSaved)
  return (
    <AdminCard title={text.title} lead={text.lead}>
      <dl className="mb-4 grid gap-3 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted">{text.email}</dt>
          <dd className="m-0 font-semibold break-all">{user.email}</dd>
        </div>
        <div>
          <dt className="text-muted">{text.role}</dt>
          <dd className="m-0 font-semibold">{panel.roles[user.role]}</dd>
        </div>
      </dl>
      <form
        noValidate
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          void form.submit()
        }}
      >
        <TextInput id="profile-name" name="name" label={text.fullName} autoComplete="name" maxLength={120} value={form.fullName} onChange={(e) => form.setFullName(e.target.value)} />
        <SubmitRow state={form.state} label={text.save} sendingLabel={text.saving} />
      </form>
    </AdminCard>
  )
}
