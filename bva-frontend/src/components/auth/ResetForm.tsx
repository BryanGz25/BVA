import AuthLinks from './AuthLinks'
import SubmitRow from '../ui/SubmitRow'
import TextInput from '../ui/TextInput'
import { useResetPassword } from '../../hooks/usePasswordRecovery'
import { PATHS } from '../../routing/paths'
import { account } from '../../content/es'

const { reset: text, links } = account
const LINKS = [
  { to: PATHS.login, label: links.backToLogin },
  { to: PATHS.forgotPassword, label: links.askAgain },
]

/** Contraseña nueva con el token del enlace recibido por correo. */
export default function ResetForm({ token }: { token: string }) {
  const form = useResetPassword(token)
  if (!token) {
    return (
      <>
        <p role="alert" className="text-error">{text.noToken}</p>
        <AuthLinks links={LINKS} />
      </>
    )
  }
  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault()
        void form.submit()
      }}
    >
      <TextInput id="reset-password" name="password" type="password" label={text.password} autoComplete="new-password" value={form.password} onChange={(e) => form.setPassword(e.target.value)} required />
      <TextInput id="reset-confirm" name="confirm" type="password" label={text.confirm} autoComplete="new-password" value={form.confirm} onChange={(e) => form.setConfirm(e.target.value)} required />
      <SubmitRow state={form.state} label={text.submit} sendingLabel={text.sending} />
      <AuthLinks links={LINKS} />
    </form>
  )
}
