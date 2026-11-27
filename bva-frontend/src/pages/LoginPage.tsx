import LoginForm from '../components/auth/LoginForm'
import SectionHeading from '../components/ui/SectionHeading'
import { usePageMeta } from '../hooks/usePageMeta'
import { login, pages } from '../content/es'

/** /ingresar: inicio de sesión de clientes y administradores. */
export default function LoginPage() {
  usePageMeta({ title: pages.login.title, description: pages.login.description })
  return (
    <section className="bg-ink pt-[calc(var(--spacing-header)+4rem)] pb-24 text-white" aria-labelledby="login-title">
      <div className="page-container flex flex-wrap items-start justify-between gap-12">
        <SectionHeading as="h1" id="login-title" eyebrow={login.eyebrow} title={login.title} lead={login.lead} onDark />
        <LoginForm />
      </div>
    </section>
  )
}
