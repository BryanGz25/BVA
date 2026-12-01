import Button from '../ui/Button'
import TextInput from '../ui/TextInput'
import StatusMessage from '../ui/StatusMessage'
import AuthLinks from './AuthLinks'
import { useLoginForm } from '../../hooks/useLoginForm'
import { PATHS } from '../../routing/paths'
import { account, login } from '../../content/es'

const { form: text } = login

/** Formulario de inicio de sesión: la lógica vive en useLoginForm; aquí solo se muestra. */
export default function LoginForm() {
  const { values, status, message, handleChange, handleSubmit } = useLoginForm()
  const sending = status === 'sending'

  return (
    <form
      className="flex w-full max-w-[28rem] flex-col gap-6 rounded-lg bg-white p-[clamp(1.5rem,4vw,2.5rem)] text-ink"
      onSubmit={handleSubmit}
      noValidate
    >
      <div>
        <TextInput
          id="login-tenant"
          name="tenant"
          label={text.tenant}
          autoComplete="organization"
          autoCapitalize="none"
          value={values.tenant}
          onChange={handleChange}
        />
        <p className="mt-2 text-[0.85rem] text-muted">{text.tenantHelp}</p>
      </div>
      <TextInput
        id="login-email"
        name="email"
        type="email"
        label={text.email}
        autoComplete="username"
        value={values.email}
        onChange={handleChange}
        required
      />
      <TextInput
        id="login-password"
        name="password"
        type="password"
        label={text.password}
        autoComplete="current-password"
        value={values.password}
        onChange={handleChange}
        required
      />
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={sending}>
          {sending ? text.sending : text.submit}
        </Button>
        <StatusMessage tone={status === 'ok' ? 'ok' : status === 'error' ? 'error' : 'neutral'}>{message}</StatusMessage>
      </div>
      <AuthLinks
        links={[
          { to: PATHS.forgotPassword, label: account.links.forgot },
          { to: PATHS.register, label: account.links.register },
        ]}
      />
    </form>
  )
}
