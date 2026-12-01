import AdminForbidden from '../components/admin/AdminForbidden'
import DemoAdmin from '../components/admin/DemoAdmin'
import IdleWarning from '../components/admin/IdleWarning'
import LiveAdmin from '../components/admin/LiveAdmin'
import PageLoader from '../components/ui/PageLoader'
import { admin, adminLive } from '../content/es'
import { useAdminSession } from '../hooks/useAdminSession'
import { usePageMeta } from '../hooks/usePageMeta'

/**
 * /admin: panel del super administrador. Pide sesión al servidor; sin sesión lleva a /ingresar y con
 * sesión de empresa explica que no tiene permiso. Con sesión trabaja sobre la API real; solo si el
 * servidor no responde muestra la demostración con datos de ejemplo y lo avisa.
 */
export default function AdminPage() {
  usePageMeta({ title: admin.title, description: admin.description, noindex: true })
  const session = useAdminSession()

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
  if (session.status === 'forbidden') return <AdminForbidden />

  const live = session.status === 'ok'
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
            {live && (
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
          {live ? adminLive.liveNotice : admin.offlineNotice}
        </p>
        {live ? <LiveAdmin /> : <DemoAdmin />}
      </div>
    </section>
  )
}
