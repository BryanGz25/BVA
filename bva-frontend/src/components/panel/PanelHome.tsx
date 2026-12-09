import Button from '../ui/Button'
import AdminCard from '../admin/AdminCard'
import CrmHomeStats from '../crm/CrmHomeStats'
import PanelAccountSummary from './PanelAccountSummary'
import PanelIndicators from './PanelIndicators'
import { MODULE_LABELS, type ModuleKey } from '../../config/adminDemo'
import { hasWhatsapp, whatsappUrl } from '../../config/site'
import { panel } from '../../content/es'
import { initials } from '../../utils/blankPreview'
import { tenantSiteUrl } from '../../routing/paths'
import type { PanelTab } from '../../utils/tenantPanel'
import type { TenantSession } from '../../hooks/useTenantSession'

const DATE = new Intl.DateTimeFormat('es-CR', { day: 'numeric', month: 'long', year: 'numeric' })
const { home: text } = panel

/** Inicio del panel: la empresa, sus módulos activos y accesos rápidos según el rol. */
export default function PanelHome({ session, tabs, onTab }: { session: TenantSession; tabs: PanelTab[]; onTab: (t: PanelTab) => void }) {
  const { user, tenant, modules } = session
  if (!user || !tenant) return null
  return (
    <div className="grid gap-6">
      <AdminCard title={text.greeting(user.fullName)} lead={text.lead}>
        <div className="grid grid-cols-[auto_1fr] items-center gap-4 rounded-md bg-subtle p-4">
          <span
            aria-hidden="true"
            className="grid size-14 place-items-center rounded-md font-display text-xl font-bold text-white"
            style={{ background: tenant.primaryColor }}
          >
            {initials(tenant.name)}
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-xs font-semibold tracking-wide text-dim uppercase">{text.company}</span>
            <p className="font-display text-xl font-bold wrap-break-word">{tenant.name}</p>
            <p className="flex flex-wrap items-center gap-2 text-sm text-dim">
              <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-semibold text-fg">{panel.status[tenant.status]}</span>
              {text.since(DATE.format(new Date(tenant.createdAt)))}
            </p>
          </div>
        </div>
      </AdminCard>

      {tabs.includes('plan') && <PanelAccountSummary onTab={onTab} />}

      <CrmHomeStats />

      <PanelIndicators tourism={tenant.industry === 'tourism' || modules.includes('tourism')} />

      <AdminCard title={text.modules}>
        {modules.length ? (
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
            {modules.map((m) => (
              <li key={m} className="rounded-full bg-[rgba(47,91,255,0.1)] px-3 py-1.5 text-sm font-semibold text-blue-strong dark:text-blue-soft">
                ✓ {MODULE_LABELS[m as ModuleKey] ?? m}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-dim">{text.noModules}</p>
        )}
      </AdminCard>

      <AdminCard title={text.shortcuts} lead={text.help}>
        <div className="flex flex-wrap gap-3">
          {tabs.includes('solicitudes') && <Button onClick={() => onTab('solicitudes')}>{text.seeRequests}</Button>}
          <Button variant="secondary" href={tenantSiteUrl(tenant.slug)}>{text.seeSite} ↗</Button>
          {tabs.includes('modulos') && <Button variant="secondary" onClick={() => onTab('modulos')}>{text.addModules}</Button>}
          <Button variant="secondary" onClick={() => onTab('privacidad')}>{text.myData}</Button>
          {tabs.includes('soporte') && <Button variant="secondary" onClick={() => onTab('soporte')}>{text.ticket}</Button>}
          {hasWhatsapp && (
            <Button variant="ghost" href={whatsappUrl(`Hola BVA, soy de ${tenant.name} y necesito ayuda con mi panel.`)}>
              {text.support} ↗
            </Button>
          )}
        </div>
      </AdminCard>
    </div>
  )
}
