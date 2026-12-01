import { useSearchParams } from 'react-router-dom'
import AuthShell from '../components/auth/AuthShell'
import ResetForm from '../components/auth/ResetForm'
import { usePageMeta } from '../hooks/usePageMeta'
import { account } from '../content/es'

const { reset: text } = account

/** /restablecer?token=…: elegir la contraseña nueva. */
export default function ResetPasswordPage() {
  usePageMeta({ title: text.meta.title, description: text.meta.description, noindex: true })
  const token = useSearchParams()[0].get('token') ?? ''
  return (
    <AuthShell id="reset-title" eyebrow={text.eyebrow} title={text.title} lead={text.lead}>
      <ResetForm token={token} />
    </AuthShell>
  )
}
