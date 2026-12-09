import { useSubscriptionNotice } from '../hooks/useSubscriptionNotice'
import { useMemo } from 'react'
import AdminSidebar from '../components/admin/AdminSidebar'
import IdleWarning from '../components/admin/IdleWarning'
import PanelShell from '../components/admin/PanelShell'
import PanelTopBar from '../components/admin/PanelTopBar'
import PageLoader from '../components/ui/PageLoader'
import PanelHome from '../components/panel/PanelHome'
import PanelRequests from '../components/panel/PanelRequests'
import PanelModules from '../components/panel/PanelModules'
import PanelTeam from '../components/panel/PanelTeam'
import PanelAgents from '../components/panel/PanelAgents'
import PanelPrivacy from '../components/panel/PanelPrivacy'
import CrmPanel from '../components/crm/CrmPanel'
import PanelProfile from '../components/panel/PanelProfile'
import PanelBranding from '../components/panel/PanelBranding'
import PanelFiles from '../components/panel/PanelFiles'
import PanelWhatsapp from '../components/panel/PanelWhatsapp'
import PanelSupport from '../components/panel/PanelSupport'
import { useAdminTheme } from '../hooks/useAdminTheme'
import { usePageMeta } from '../hooks/usePageMeta'
import { useTenantSession } from '../hooks/useTenantSession'
import { useTabParam } from '../hooks/useTabParam'
import { buildAccentPalette } from '../utils/accentColor'
import { groupedTabs, tabsFor, type PanelTab } from '../utils/tenantPanel'
import { isCrmTab } from '../utils/crmTabs'
import { account, crm, panel } from '../content/es'

const TAB_LABELS = { ...panel.tabs, ...crm.tabs, perfil: account.profile.tab }

/**
 * /panel: panel de una empresa cliente, con su color de marca y modo claro u oscuro. Cada rol ve
 * solo sus pestañas (el servidor aplica los mismos permisos). Sin sesión lleva a /ingresar; sin
 * actividad, avisa y cierra a los 5 minutos.
 */
export default function PanelPage() {
  usePageMeta({ title: panel.title, description: panel.description, noindex: true })
  const inactiveSubscription = useSubscriptionNotice()
  const session = useTenantSession()
  const { theme, isDark, toggle } = useAdminTheme()
  // Antes de tener la sesión no se sabe el rol: sin pestañas, la URL se respeta igual.
  const tabs: PanelTab[] = session.user ? tabsFor(session.user.role, session.modules) : []
  const [current, setTab] = useTabParam<PanelTab>(tabs, 'inicio')
  const color = session.tenant?.primaryColor
  const accent = useMemo(() => (color ? buildAccentPalette(color) : undefined), [color])

  if (session.status !== 'ok' || !session.user || !session.tenant) {
    return (
      <PanelShell theme={theme} busy={session.status === 'checking'}>
        {session.status === 'error' ? (
          <p role="alert" className="mt-8 rounded-md border border-edge bg-surface p-4 text-error">{panel.error}</p>
        ) : (
          <>
            <p className="pt-8 text-sm text-dim">{panel.checking}</p>
            <PageLoader page />
          </>
        )}
      </PanelShell>
    )
  }

  const { user, tenant } = session
  return (
    <PanelShell theme={theme} labelledBy="panel-title" accent={accent}>
      {session.idle.phase.phase === 'warning' && (
        <IdleWarning secondsLeft={session.idle.phase.secondsLeft} onStay={session.idle.stayConnected} onLeave={session.logout} />
      )}
      <PanelTopBar
        title={tenant.name}
        titleId="panel-title"
        subtitle={panel.signedIn(user.fullName, panel.roles[user.role])}
        leading={
          <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-md bg-accent font-display text-lg font-bold text-accent-contrast sm:size-12">
            {tenant.name.charAt(0)}
          </span>
        }
        isDark={isDark}
        onToggleTheme={toggle}
        onLogout={session.logout}
        logoutLabel={panel.logout}
      />
      {inactiveSubscription && <div role="alert" className="mt-4 rounded-md border border-edge bg-subtle p-4 text-fg">
        <p>{panel.subscriptionInactive}</p>
        {tabs.includes('plan') && <button type="button" className="mt-2 cursor-pointer font-semibold underline" onClick={() => setTab('plan')}>{crm.tabs.plan}</button>}
      </div>}
      <p className="mt-3 text-xs text-dim">{panel.sessionNote}</p>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <AdminSidebar tabs={groupedTabs(tabs).map((t) => ({ id: t.id, label: TAB_LABELS[t.id], group: panel.groups[t.group] }))} active={current} onSelect={setTab} label={panel.nav} />
        <div key={current} className="min-w-0 animate-panel-in">
          {current === 'inicio' && <PanelHome session={session} tabs={tabs} onTab={setTab} />}
          {current === 'solicitudes' && <PanelRequests canConvert={session.modules.includes('crm')} />}
          {current === 'whatsapp' && <PanelWhatsapp role={user.role} />}
          {isCrmTab(current) && <CrmPanel tab={current} role={user.role} company={tenant.name} modules={session.modules} />}
          {current === 'archivos' && <PanelFiles role={user.role} />}
          {current === 'modulos' && <PanelModules active={session.modules} company={tenant.name} />}
          {current === 'agentes' && <PanelAgents role={user.role} modules={session.modules} company={tenant.name} />}
          {current === 'soporte' && <PanelSupport />}
          {current === 'equipo' && <PanelTeam role={user.role} selfId={user.id} />}
          {current === 'marca' && <PanelBranding tenant={tenant} onSaved={session.updateTenant} />}
          {current === 'perfil' && <PanelProfile user={user} onUserChange={session.updateUser} />}
          {current === 'privacidad' && <PanelPrivacy session={session} />}
        </div>
      </div>
    </PanelShell>
  )
}
