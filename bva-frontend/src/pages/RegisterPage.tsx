import AuthShell from '../components/auth/AuthShell'
import RegisterForm from '../components/auth/RegisterForm'
import { usePageMeta } from '../hooks/usePageMeta'
import { account } from '../content/es'

const { register: text } = account

/** /registro: alta de una empresa con su dueño. */
export default function RegisterPage() {
  usePageMeta({ title: text.meta.title, description: text.meta.description })
  return (
    <AuthShell id="register-title" eyebrow={text.eyebrow} title={text.title} lead={text.lead}>
      <RegisterForm />
    </AuthShell>
  )
}
