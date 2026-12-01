import { useLocation } from 'react-router-dom'
import LoginForm from '../components/auth/LoginForm'
import SectionHeading from '../components/ui/SectionHeading'
import { usePageMeta } from '../hooks/usePageMeta'
import { login, pages, session } from '../content/es'

/** Llegó aquí porque la sesión se cerró por inactividad (lo indica el panel al cerrarla). */
const isExpired = (state: unknown) => (state as { expired?: unknown } | null)?.expired === true

/** /ingresar: inicio de sesión de clientes y administradores. */
export default function LoginPage() {
  usePageMeta({ title: pages.login.title, description: pages.login.description })
  const expired = isExpired(useLocation().state)
  return (
    <section className="bg-ink pt-[calc(var(--spacing-header)+4rem)] pb-24 text-white" aria-labelledby="login-title">
      <div className="page-container flex flex-wrap items-start justify-between gap-12">
        <div className="flex max-w-[560px] flex-col gap-6">
          <SectionHeading as="h1" id="login-title" eyebrow={login.eyebrow} title={login.title} lead={login.lead} onDark />
          {expired && (
            <p role="status" className="rounded-md border border-[#f59e0b]/50 bg-[rgba(245,158,11,0.12)] px-4 py-3 text-[0.9rem] text-white">
              {session.expired}
            </p>
          )}
        </div>
        <LoginForm />
      </div>
    </section>
  )
}
