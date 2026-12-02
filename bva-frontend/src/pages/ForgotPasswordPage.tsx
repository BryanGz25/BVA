import AuthShell from '../components/auth/AuthShell'
import ForgotForm from '../components/auth/ForgotForm'
import { usePageMeta } from '../hooks/usePageMeta'
import { account } from '../content/es'

const { forgot: text } = account

/** /recuperar: pedir el enlace para restablecer la contraseña. */
export default function ForgotPasswordPage() {
  usePageMeta({ title: text.meta.title, description: text.meta.description, noindex: true })
  return (
    <AuthShell id="forgot-title" eyebrow={text.eyebrow} title={text.title} lead={text.lead}>
      <ForgotForm />
    </AuthShell>
  )
}
