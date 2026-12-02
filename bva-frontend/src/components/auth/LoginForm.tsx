import Button from '../ui/Button'
import TextInput from '../ui/TextInput'
import StatusMessage from '../ui/StatusMessage'
import AuthLinks from './AuthLinks'
import ChoiceChips from './ChoiceChips'
import PasswordField from './PasswordField'
import { PATHS } from '../../routing/paths'
import { account, login } from '../../content/es'
import type { LoginAudience, LoginFormApi } from '../../hooks/useLoginForm'

const { form: text } = login
const AUDIENCES: readonly { value: LoginAudience; label: string }[] = [
  { value: 'client', label: text.audience.client },
  { value: 'bva', label: text.audience.bva },
]

/** Formulario de inicio de sesión: la lógica vive en useLoginForm (la página lo comparte con la tarjeta). */
export default function LoginForm({ form }: { form: LoginFormApi }) {
  const { values, audience, status, message, handleChange, chooseAudience, handleSubmit } = form
  const sending = status === 'sending' || status === 'ok'

  return (
    <form className="flex flex-col gap-5" onSubmit={(e) => void handleSubmit(e)} noValidate>
      <ChoiceChips label={text.audience.label} value={audience} options={AUDIENCES} onChange={chooseAudience} />
      {audience === 'client' && (
        <div className="animate-[fade-in_240ms_ease-out_both]">
          <TextInput
            id="login-tenant"
            name="tenant"
            label={text.tenant}
            autoComplete="organization"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="cafe-la-esquina"
            value={values.tenant}
            onChange={handleChange}
            required
          />
          <p className="mt-2 text-[0.85rem] text-muted">{text.tenantHelp}</p>
        </div>
      )}
      <TextInput id="login-email" name="email" type="email" label={text.email} autoComplete="username" value={values.email} onChange={handleChange} required />
      <PasswordField id="login-password" label={text.password} autoComplete="current-password" value={values.password} onChange={handleChange} />
      <div className="flex flex-col gap-3">
        <Button type="submit" disabled={sending} className="w-full">
          {sending ? text.sending : `${text.submit} →`}
        </Button>
        {/* En un div: StatusMessage trae una base flexible pensada para ir en fila. */}
        <div>
          <StatusMessage tone={status === 'ok' ? 'ok' : status === 'error' ? 'error' : 'neutral'}>{message}</StatusMessage>
        </div>
      </div>
      <AuthLinks links={[{ to: PATHS.forgotPassword, label: account.links.forgot }]} />
    </form>
  )
}
