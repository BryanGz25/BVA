import AuthLinks from './AuthLinks'
import SubmitRow from '../ui/SubmitRow'
import TextInput from '../ui/TextInput'
import { useForgotPassword } from '../../hooks/usePasswordRecovery'
import { PATHS } from '../../routing/paths'
import { account } from '../../content/es'

const { forgot: text, links } = account

/** Pide el enlace para restablecer la contraseña. */
export default function ForgotForm() {
  const form = useForgotPassword()
  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault()
        void form.submit()
      }}
    >
      <TextInput id="forgot-tenant" name="organization" label={text.tenant} autoComplete="organization" autoCapitalize="none" value={form.tenant} onChange={(e) => form.setTenant(e.target.value)} required />
      <TextInput id="forgot-email" name="email" type="email" label={text.email} autoComplete="username" value={form.email} onChange={(e) => form.setEmail(e.target.value)} required />
      <SubmitRow state={form.state} label={text.submit} sendingLabel={text.sending} />
      <AuthLinks links={[{ to: PATHS.login, label: links.backToLogin }]} />
    </form>
  )
}
