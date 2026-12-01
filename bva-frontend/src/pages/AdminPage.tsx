import AdminSections from '../components/admin/AdminSections'
import AdminSidebar from '../components/admin/AdminSidebar'
import IdleWarning from '../components/admin/IdleWarning'
import PanelShell from '../components/admin/PanelShell'
import PanelTopBar from '../components/admin/PanelTopBar'
import PageLoader from '../components/ui/PageLoader'
import { admin } from '../content/es'
import { useAdminPanel } from '../hooks/useAdminPanel'
import { useAdminSession } from '../hooks/useAdminSession'
import { useAdminTheme } from '../hooks/useAdminTheme'
import { usePageMeta } from '../hooks/usePageMeta'

/**
 * /admin: panel del super administrador. Pide sesión al servidor; sin sesión lleva a /ingresar.
 * Si el servidor no responde, muestra la demostración con datos de ejemplo y lo avisa.
 * Sin actividad, avisa el último minuto y cierra la sesión a los 5.
 */
export default function AdminPage() {
  usePageMeta({ title: admin.title, description: admin.description, noindex: true })
  const session = useAdminSession()
  const api = useAdminPanel()
  const { theme, isDark, toggle } = useAdminTheme()

  if (session.status === 'checking') {
    return (
      <PanelShell theme={theme} busy>
        <p className="pt-8 text-sm text-dim">{admin.sessionCheck}</p>
        <PageLoader page />
      </PanelShell>
    )
  }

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
        onLogout={session.status === 'ok' ? session.logout : undefined}
        logoutLabel={admin.logout}
      />

      <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-edge bg-surface px-3 py-1 text-xs text-dim">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-amber-500" />
        {session.status === 'offline' ? admin.offlineNotice : admin.demoNotice}
      </p>

      {api.notice && (
        <p
          role="status"
          className="mt-3 flex animate-fade-in items-center justify-between gap-3 rounded-md bg-success px-4 py-2 text-sm font-semibold text-white"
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

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <AdminSidebar
          tabs={admin.tabs}
          active={api.tab}
          onSelect={api.setTab}
          label={admin.sectionsLabel}
        />
        <div key={`${api.tab}-${api.selected?.id ?? ''}`} className="min-w-0 animate-panel-in">
          <AdminSections api={api} />
        </div>
      </div>
    </PanelShell>
  )
}
