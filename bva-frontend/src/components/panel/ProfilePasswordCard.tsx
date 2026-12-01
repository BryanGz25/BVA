import AdminCard from '../admin/AdminCard'
import SubmitRow from '../ui/SubmitRow'
import TextInput from '../ui/TextInput'
import { useChangePassword } from '../../hooks/useProfile'
import { account } from '../../content/es'

const { profile: text } = account

/** Cambiar la contraseña. El correo va oculto para que el gestor de contraseñas sepa de qué cuenta es. */
export default function ProfilePasswordCard({ email }: { email: string }) {
  const form = useChangePassword()
  return (
    <AdminCard title={text.passwordTitle} lead={text.passwordLead}>
      <form
        noValidate
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault()
          void form.submit()
        }}
      >
        <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
        <TextInput id="profile-current" name="current" type="password" label={text.current} autoComplete="current-password" value={form.values.current} onChange={(e) => form.change('current', e.target.value)} />
        <TextInput id="profile-next" name="next" type="password" label={text.next} autoComplete="new-password" value={form.values.next} onChange={(e) => form.change('next', e.target.value)} />
        <TextInput id="profile-confirm" name="confirm" type="password" label={text.confirm} autoComplete="new-password" value={form.values.confirm} onChange={(e) => form.change('confirm', e.target.value)} />
        <SubmitRow state={form.state} label={text.change} sendingLabel={text.saving} />
      </form>
    </AdminCard>
  )
}
