import { signal } from '@angular/core'
import { forgotPassword, resetPassword } from '../services/accountService'
import { isEmail, passwordProblem } from '../utils/account'
import { account } from '../content/es'
import { useSubmit } from './useSubmit'

/** Pedir el enlace de recuperación. La respuesta es igual exista o no la cuenta. */
export function useForgotPassword() {
  const email = signal('')
  const { state, run, fail } = useSubmit()

  const submit = async () => {
    if (!email().trim()) return fail(account.errors.required)
    if (!isEmail(email())) return fail(account.errors.email)
    await run(() => forgotPassword(email().trim()), account.forgot.sent)
  }

  return { email, submit, state }
}

/** Elegir la contraseña nueva con el token del enlace. */
export function useResetPassword(token: () => string) {
  const password = signal('')
  const confirm = signal('')
  const { state, run, fail } = useSubmit()

  const submit = async () => {
    const problem = passwordProblem(password(), confirm())
    if (problem) return fail(problem)
    const ok = await run(() => resetPassword(token(), password()), account.reset.done)
    if (ok) {
      password.set('')
      confirm.set('')
    }
  }

  return { password, confirm, submit, state }
}
