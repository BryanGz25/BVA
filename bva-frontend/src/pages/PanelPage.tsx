import IdleWarning from '../components/admin/IdleWarning'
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
import { usePageMeta } from '../hooks/usePageMeta'
import { useTenantSession } from '../hooks/useTenantSession'
import { useTabParam } from '../hooks/useTabParam'
import { tabsFor, type PanelTab } from '../utils/tenantPanel'
import { isCrmTab } from '../utils/crmTabs'
import { account, crm, panel } from '../content/es'

const TAB_LABELS = { ...panel.tabs, ...crm.tabs, perfil: account.profile.tab }

/**
 * /panel: panel de una empresa cliente. Cada rol ve solo sus pestañas (el servidor aplica los
 * mismos permisos). Sin sesión lleva a /ingresar; sin actividad, avisa y cierra a los 5 minutos.
 */
export default function PanelPage() {
  usePageMeta({ title: panel.title, description: panel.description, noindex: true })
  const session = useTenantSession()
  // Antes de tener la sesión no se sabe el rol: sin pestañas, la URL se respeta igual.
  const tabs: PanelTab[] = session.user ? tabsFor(session.user.role, session.modules) : []
  const [current, setTab] = useTabParam<PanelTab>(tabs, 'inicio')

  if (session.status !== 'ok' || !session.user || !session.tenant) {
    return (
      <section className="bg-mist pt-[calc(var(--spacing-header)+2.5rem)] pb-20" aria-busy={session.status === 'checking'}>
        <div className="page-container">
          {session.status === 'error' ? (
            <p role="alert" className="rounded-md bg-white p-4 text-error">{panel.error}</p>
          ) : (
            <>
              <p className="text-sm text-muted">{panel.checking}</p>
              <PageLoader page />
            </>
          )}
        </div>
      </section>
    )
  }

  const { user, tenant } = session
  return (
    <section className="bg-mist pt-[calc(var(--spacing-header)+2rem)] pb-20" aria-labelledby="panel-title">
      {session.idle.phase.phase === 'warning' && (
        <IdleWarning secondsLeft={session.idle.phase.secondsLeft} onStay={session.idle.stayConnected} onLeave={session.logout} />
      )}
      <div className="page-container">
        <header className="flex flex-wrap items-end justify-between gap-3 border-l-4 pl-4" style={{ borderColor: tenant.primaryColor }}>
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">{panel.title}</span>
            <h1 id="panel-title" className="font-display text-3xl font-semibold break-words">{tenant.name}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
            <span>{panel.signedIn(user.fullName, panel.roles[user.role])}</span>
            <button type="button" onClick={session.logout} className="min-h-9 cursor-pointer rounded-md border border-line bg-white px-3 font-semibold text-ink hover:border-ink">
              {panel.logout}
            </button>
          </div>
        </header>
        <p className="mt-2 text-xs text-muted">{panel.sessionNote}</p>

        <div className="mt-6 grid gap-6 lg:grid-cols-[14rem_1fr]">
          <nav aria-label={panel.nav} className="flex gap-2 overflow-x-auto pb-1 lg:flex-col">
            {tabs.map((t) => (
              <button
                key={t}
                type="button"
                aria-current={current === t ? 'page' : undefined}
                onClick={() => setTab(t)}
                className={`min-h-11 shrink-0 cursor-pointer rounded-md px-4 text-left text-sm font-semibold transition-colors ${current === t ? 'bg-ink text-white' : 'bg-white text-ink hover:bg-line'}`}
              >
                {TAB_LABELS[t]}
              </button>
            ))}
          </nav>
          <div className="min-w-0">
            {current === 'inicio' && <PanelHome session={session} tabs={tabs} onTab={setTab} />}
            {current === 'solicitudes' && <PanelRequests canConvert={session.modules.includes('crm')} />}
            {isCrmTab(current) && <CrmPanel tab={current} role={user.role} company={tenant.name} />}
            {current === 'modulos' && <PanelModules active={session.modules} company={tenant.name} />}
            {current === 'agentes' && <PanelAgents role={user.role} modules={session.modules} company={tenant.name} />}
            {current === 'equipo' && <PanelTeam role={user.role} selfId={user.id} />}
            {current === 'marca' && <PanelBranding tenant={tenant} onSaved={session.updateTenant} />}
            {current === 'perfil' && <PanelProfile user={user} onUserChange={session.updateUser} />}
            {current === 'privacidad' && <PanelPrivacy session={session} />}
          </div>
        </div>
      </div>
    </section>
  )
}
