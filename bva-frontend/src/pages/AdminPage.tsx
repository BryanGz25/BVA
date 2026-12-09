import AdminForbidden from '../components/admin/AdminForbidden'
import DemoAdmin from '../components/admin/DemoAdmin'
import IdleWarning from '../components/admin/IdleWarning'
import LiveAdmin from '../components/admin/LiveAdmin'
import AdminSearch from '../components/admin/AdminSearch'
import PanelShell from '../components/admin/PanelShell'
import PanelTopBar from '../components/admin/PanelTopBar'
import PageLoader from '../components/ui/PageLoader'
import { admin, adminLive } from '../content/es'
import { useAdminSession } from '../hooks/useAdminSession'
import { useAdminTheme } from '../hooks/useAdminTheme'
import { usePageMeta } from '../hooks/usePageMeta'

/**
 * /admin: panel del super administrador. Pide sesión al servidor; sin sesión lleva a /ingresar y con
 * sesión de empresa explica que no tiene permiso. Con sesión trabaja sobre la API real; solo si el
 * servidor no responde muestra la demostración con datos de ejemplo y lo avisa.
 * Barra y menú fijos, modo claro u oscuro recordado; sin actividad avisa y cierra a los 5 minutos.
 */
export default function AdminPage() {
  usePageMeta({ title: admin.title, description: admin.description, noindex: true })
  const session = useAdminSession()
  const { theme, isDark, toggle } = useAdminTheme()

  if (session.status === 'checking') {
    return (
      <PanelShell theme={theme} busy>
        <p className="pt-8 text-sm text-dim">{admin.sessionCheck}</p>
        <PageLoader page />
      </PanelShell>
    )
  }
  if (session.status === 'forbidden') return <AdminForbidden />

  const live = session.status === 'ok'
  return (
    <PanelShell theme={theme} labelledBy="admin-title">
      {session.idle.phase.phase === 'warning' && (
        <IdleWarning
          secondsLeft={session.idle.phase.secondsLeft}
          onStay={session.idle.stayConnected}
          onLeave={session.logout}
        />
      )}
      <PanelTopBar
        title={admin.title}
        titleId="admin-title"
        subtitle={session.profile ? admin.signedIn(session.profile.fullName) : admin.session}
        isDark={isDark}
        onToggleTheme={toggle}
        center={live ? <AdminSearch /> : undefined}
        onLogout={live ? session.logout : undefined}
        logoutLabel={admin.logout}
      />
      <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-edge bg-surface px-3 py-1 text-xs text-dim">
        <span aria-hidden="true" className={`size-1.5 rounded-full ${live ? 'bg-emerald-500' : 'bg-amber-500'}`} />
        {live ? adminLive.liveNotice : admin.offlineNotice}
      </p>
      {live ? <LiveAdmin /> : <DemoAdmin />}
    </PanelShell>
  )
}
