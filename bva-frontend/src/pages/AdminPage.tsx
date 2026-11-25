import AdminOverview, { AdminIncome } from '../components/admin/AdminOverview'
import { AdminAgents, AdminAudit, AdminCampaigns, AdminRequests } from '../components/admin/AdminLists'
import AdminSecurity from '../components/admin/AdminSecurity'
import AdminTenants from '../components/admin/AdminTenants'
import { admin } from '../content/es'
import { useAdminPanel } from '../hooks/useAdminPanel'
import { usePageMeta } from '../hooks/usePageMeta'

/** /admin: panel del super administrador (vista previa con datos de ejemplo). */
export default function AdminPage() {
  usePageMeta({ title: admin.title, description: admin.description })
  const { tab, setTab, tenants, toggleModule, blocks, release } = useAdminPanel()

  return (
    <section className="bg-ink pt-[calc(var(--spacing-header)+2.5rem)] pb-20 text-white" aria-labelledby="admin-title">
      <div className="page-container">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h1 id="admin-title" className="font-display text-3xl font-semibold">{admin.title}</h1>
          <p className="text-sm text-muted-on-dark">{admin.session}</p>
        </div>
        <p className="mt-3 rounded-md border border-line-dark bg-ink-soft px-4 py-2 text-sm text-muted-on-dark">
          {admin.demoNotice}
        </p>
        <div className="mt-6 grid gap-6 lg:grid-cols-[14rem_1fr]">
          <nav aria-label="Secciones del panel" className="flex gap-2 overflow-x-auto lg:flex-col">
            {admin.tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                aria-current={tab === t.id ? 'page' : undefined}
                onClick={() => setTab(t.id)}
                className={`min-h-11 shrink-0 cursor-pointer rounded-md px-4 text-left text-sm font-semibold transition-colors ${
                  tab === t.id ? 'bg-blue text-white' : 'text-muted-on-dark hover:bg-ink-soft hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>
          <div className="min-w-0">
            {tab === 'overview' && <AdminOverview />}
            {tab === 'tenants' && <AdminTenants tenants={tenants} onToggle={toggleModule} />}
            {tab === 'income' && <AdminIncome />}
            {tab === 'audit' && <AdminAudit />}
            {tab === 'campaigns' && <AdminCampaigns />}
            {tab === 'requests' && <AdminRequests />}
            {tab === 'agents' && <AdminAgents />}
            {tab === 'security' && <AdminSecurity blocks={blocks} onRelease={release} />}
          </div>
        </div>
      </div>
    </section>
  )
}
