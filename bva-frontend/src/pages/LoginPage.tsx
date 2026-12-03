import { useLocation } from 'react-router-dom'
import PanelIgnition from '../components/auth/panel/PanelIgnition'
import AuthShell from '../components/auth/AuthShell'
import LoginForm from '../components/auth/LoginForm'
import { useLoginForm } from '../hooks/useLoginForm'
import { usePageMeta } from '../hooks/usePageMeta'
import { loginPass } from '../utils/authPass'
import { login, pages, session } from '../content/es'

/** Llegó aquí porque la sesión se cerró por inactividad (lo indica el panel al cerrarla). */
const isExpired = (state: unknown) => (state as { expired?: unknown } | null)?.expired === true

/** /ingresar: inicio de sesión de clientes y del equipo de BVA, con su panel que se enciende mientras escribe. */
export default function LoginPage() {
  usePageMeta({ title: pages.login.title, description: pages.login.description })
  const expired = isExpired(useLocation().state)
  const form = useLoginForm()
  const notice = expired ? (
    <p role="status" className="rounded-md border border-[#f59e0b]/50 bg-[rgba(245,158,11,0.12)] px-4 py-3 text-[0.9rem] text-white">
      {session.expired}
    </p>
  ) : null

  return (
    <AuthShell
      id="login-title"
      eyebrow={login.eyebrow}
      title={login.title}
      lead={login.lead}
      notice={notice}
      preview={<PanelIgnition view={loginPass(form)} />}
      tab="login"
    >
      <LoginForm form={form} />
    </AuthShell>
  )
}
