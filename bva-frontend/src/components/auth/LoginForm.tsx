import Button from '../ui/Button'
import TextInput from '../ui/TextInput'
import StatusMessage from '../ui/StatusMessage'
import AuthLinks from './AuthLinks'
import PasswordField from './PasswordField'
import { PATHS } from '../../routing/paths'
import { account, login } from '../../content/es'
import type { LoginFormApi } from '../../hooks/useLoginForm'

const { form: text } = login

/** Formulario de inicio de sesión: la lógica vive en useLoginForm (la página lo comparte con la tarjeta). */
export default function LoginForm({ form }: { form: LoginFormApi }) {
  const { values, status, message, choices, needCode, handleChange, handleSubmit, choose } = form
  const sending = status === 'sending' || status === 'ok'

  return (
    <form className="flex flex-col gap-5" onSubmit={(e) => void handleSubmit(e)} noValidate>
      <TextInput id="login-email" name="email" type="email" label={text.email} autoComplete="username" value={values.email} onChange={handleChange} required />
      <PasswordField id="login-password" label={text.password} autoComplete="current-password" value={values.password} onChange={handleChange} />
      {needCode && (
        <TextInput id="login-code" name="code" label={text.code} inputMode="numeric" autoComplete="one-time-code" maxLength={7} value={values.code} onChange={handleChange} required autoFocus />
      )}
      {choices ? (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm font-semibold">{text.chooseLabel}</legend>
          {choices.map((choice) => (
            <Button key={choice.slug ?? 'bva'} variant="ghost" disabled={sending} className="w-full justify-between" onClick={() => choose(choice.slug)}>
              {choice.name} →
            </Button>
          ))}
        </fieldset>
      ) : (
        <Button type="submit" disabled={sending} className="w-full">
          {sending ? text.sending : `${text.submit} →`}
        </Button>
      )}
      {/* En un div: StatusMessage trae una base flexible pensada para ir en fila. */}
      <div>
        <StatusMessage tone={status === 'ok' ? 'ok' : status === 'error' ? 'error' : 'neutral'}>{message}</StatusMessage>
      </div>
      <AuthLinks links={[{ to: PATHS.forgotPassword, label: account.links.forgot }]} />
    </form>
  )
}
