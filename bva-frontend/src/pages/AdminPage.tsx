import AdminSections from '../components/admin/AdminSections'
import IdleWarning from '../components/admin/IdleWarning'
import PageLoader from '../components/ui/PageLoader'
import { admin } from '../content/es'
import { useAdminPanel } from '../hooks/useAdminPanel'
import { useAdminSession } from '../hooks/useAdminSession'
import { usePageMeta } from '../hooks/usePageMeta'

/**
 * /admin: panel del super administrador. Pide sesión al servidor; sin sesión lleva a /ingresar.
 * Si el servidor no responde, muestra la demostración con datos de ejemplo y lo avisa.
 */
export default function AdminPage() {
  usePageMeta({ title: admin.title, description: admin.description, noindex: true })
  const session = useAdminSession()
  const api = useAdminPanel()

  if (session.status === 'checking') {
    return (
      <section
        className="bg-ink pt-[calc(var(--spacing-header)+2.5rem)] pb-20 text-white"
        aria-busy="true"
      >
        <div className="page-container">
          <p className="text-sm text-muted-on-dark">{admin.sessionCheck}</p>
          <PageLoader page />
        </div>
      </section>
    )
  }

  return (
    <section
      className="bg-ink pt-[calc(var(--spacing-header)+2.5rem)] pb-20 text-white"
      aria-labelledby="admin-title"
    >
      {session.idle.phase.phase === 'warning' && (
        <IdleWarning secondsLeft={session.idle.phase.secondsLeft} onStay={session.idle.stayConnected} onLeave={session.logout} />
      )}
      <div className="page-container">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h1 id="admin-title" className="font-display text-3xl font-semibold">
            {admin.title}
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-on-dark">
            <span>
              {session.profile ? admin.signedIn(session.profile.fullName) : admin.session}
            </span>
            {session.status === 'ok' && (
              <button
                type="button"
                onClick={session.logout}
                className="min-h-9 cursor-pointer rounded-md border border-line-dark px-3 font-semibold text-white hover:bg-ink-soft"
              >
                {admin.logout}
              </button>
            )}
          </div>
        </div>
        <p className="mt-3 rounded-md border border-line-dark bg-ink-soft px-4 py-2 text-sm text-muted-on-dark">
          {session.status === 'offline' ? admin.offlineNotice : admin.demoNotice}
        </p>
        {api.notice && (
          <p
            role="status"
            className="mt-3 flex items-center justify-between gap-3 rounded-md bg-success px-4 py-2 text-sm font-semibold text-white"
          >
            {api.notice}
            <button
              type="button"
              onClick={api.clearNotice}
              aria-label="Cerrar aviso"
              className="cursor-pointer px-2"
            >
              ×
            </button>
          </p>
        )}
        <div className="mt-6 grid gap-6 lg:grid-cols-[14rem_1fr]">
          <nav aria-label="Secciones del panel" className="flex gap-2 overflow-x-auto lg:flex-col">
            {admin.tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-current={api.tab === t.id ? 'page' : undefined}
                onClick={() => api.setTab(t.id)}
                className={`min-h-11 shrink-0 cursor-pointer rounded-md px-4 text-left text-sm font-semibold transition-colors ${
                  api.tab === t.id
                    ? 'bg-blue text-white'
                    : 'text-muted-on-dark hover:bg-ink-soft hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>
          <div className="min-w-0">
            <AdminSections api={api} />
          </div>
        </div>
      </div>
    </section>
  )
}
