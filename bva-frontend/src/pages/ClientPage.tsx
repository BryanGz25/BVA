import { useMemo } from 'react'
import AdminSidebar from '../components/admin/AdminSidebar'
import PanelShell from '../components/admin/PanelShell'
import PanelTopBar from '../components/admin/PanelTopBar'
import ClientModule from '../components/client/ClientModule'
import ClientOverview from '../components/client/ClientOverview'
import ClientPlan from '../components/client/ClientPlan'
import PageLoader from '../components/ui/PageLoader'
import { client } from '../content/es'
import { useAdminTheme } from '../hooks/useAdminTheme'
import { useClientPanel, type ClientTab } from '../hooks/useClientPanel'
import { usePageMeta } from '../hooks/usePageMeta'
import { buildAccentPalette } from '../utils/accentColor'
import { moduleName } from '../utils/clientKpis'

/**
 * /mi-negocio: panel de una empresa cliente. Muestra solo los módulos que BVA le habilitó, con el
 * color de marca de la empresa, y su plan con la propuesta de mejora.
 */
export default function ClientPage() {
  usePageMeta({ title: client.title, description: client.description, noindex: true })
  const api = useClientPanel()
  const { theme, isDark, toggle } = useAdminTheme()
  const { overview } = api

  const tabs = useMemo(
    () => [
      { id: 'overview' as ClientTab, label: client.tabs.overview },
      ...(overview?.modules ?? []).map((key) => ({
        id: key as ClientTab,
        label: moduleName(key),
      })),
      { id: 'plan' as ClientTab, label: client.tabs.plan },
    ],
    [overview],
  )
  const accent = useMemo(
    () => (overview ? buildAccentPalette(overview.tenant.primaryColor) : undefined),
    [overview],
  )

  if (api.status !== 'ok' || !overview) {
    return (
      <PanelShell theme={theme} busy={api.status === 'checking'}>
        {api.status === 'offline' ? (
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-edge bg-surface p-5 text-sm">
            <p className="text-dim">{client.offline}</p>
            <button
              type="button"
              onClick={api.retry}
              className="min-h-9 cursor-pointer rounded-md border border-edge px-3 font-semibold hover:bg-subtle"
            >
              {client.retry}
            </button>
          </div>
        ) : (
          <>
            <p className="pt-8 text-sm text-dim">{client.checking}</p>
            <PageLoader page />
          </>
        )}
      </PanelShell>
    )
  }

  const { tenant, user } = overview
  return (
    <PanelShell theme={theme} labelledBy="client-title" accent={accent}>
      <PanelTopBar
        title={tenant.name}
        titleId="client-title"
        subtitle={`${client.signedIn(user.fullName)} · ${client.roles[user.role] ?? user.role}`}
        leading={
          <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-md bg-accent font-display text-lg font-bold text-accent-contrast sm:size-12"
          >
            {tenant.name.charAt(0)}
          </span>
        }
        isDark={isDark}
        onToggleTheme={toggle}
        onLogout={api.logout}
        logoutLabel={client.logout}
      />

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <AdminSidebar
          tabs={tabs}
          active={api.tab}
          onSelect={api.setTab}
          label={client.sectionsLabel}
        />
        <div key={api.tab} className="min-w-0 animate-panel-in">
          {api.tab === 'overview' && <ClientOverview overview={overview} onOpen={api.setTab} />}
          {api.tab === 'plan' && <ClientPlan overview={overview} />}
          {api.tab !== 'overview' && api.tab !== 'plan' && (
            <ClientModule moduleKey={api.tab} api={api} />
          )}
        </div>
      </div>
    </PanelShell>
  )
}
