import PanelIgnition from '../components/auth/panel/PanelIgnition'
import AuthShell from '../components/auth/AuthShell'
import RegisterForm from '../components/auth/RegisterForm'
import { usePageMeta } from '../hooks/usePageMeta'
import { useRegisterForm } from '../hooks/useRegisterForm'
import { registerPass } from '../utils/authPass'
import { account } from '../content/es'

const { register: text } = account

/** /registro: alta de una empresa con su dueño, en dos pasos y con la tarjeta de acceso en vivo. */
export default function RegisterPage() {
  usePageMeta({ title: text.meta.title, description: text.meta.description })
  const form = useRegisterForm()
  const view = registerPass({ values: form.values, status: form.state.status, created: Boolean(form.created) })
  return (
    <AuthShell
      id="register-title"
      eyebrow={text.eyebrow}
      title={text.title}
      lead={text.lead}
      preview={<PanelIgnition view={view} />}
      tab="register"
    >
      <RegisterForm form={form} />
    </AuthShell>
  )
}
