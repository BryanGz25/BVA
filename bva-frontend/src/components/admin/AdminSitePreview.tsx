import AdminSiteBody from './AdminSiteBody'
import { FilterChips } from './AdminCard'
import { admin, clientSite, modularPlan, pricing } from '../../content/es'
import type { DemoTenant } from '../../config/adminDemo'
import { siteFromTenant } from '../../utils/adminBilling'
import { SECTION_MODULE, hasChat, sectionsFor } from '../../utils/siteModel'
import {
  useSitePreviewControls,
  type PreviewDevice,
  type PreviewView,
} from '../../hooks/useSitePreviewControls'

const { preview: text } = admin
const BUTTON =
  'min-h-9 cursor-pointer rounded-md border px-3 text-xs font-semibold transition-colors'

/**
 * Vista de la página de una empresa en el panel: la página pública (y, en modulares, también su
 * panel), en computadora o celular, con la lista de secciones que tiene y por qué las tiene.
 * Se puede abrir en pantalla completa.
 */
export default function AdminSitePreview({ tenant }: { tenant: DemoTenant }) {
  const c = useSitePreviewControls()
  const site = siteFromTenant(tenant)
  const sections = sectionsFor(site)
  const views: { id: PreviewView; label: string }[] = [
    { id: 'pagina', label: text.page },
    ...(tenant.kind === 'modular' ? [{ id: 'panel' as const, label: text.panel }] : []),
  ]
  const devices: { id: PreviewDevice; label: string }[] = [
    { id: 'computadora', label: text.desktop },
    { id: 'celular', label: text.mobile },
  ]
  const planName = pricing.blankPlans.find((p) => p.id === tenant.plan)?.name ?? tenant.plan
  const moduleName = (key: string) => modularPlan.modules.find((m) => m.id === key)?.name ?? key
  const toolbar = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap gap-3">
        {views.length > 1 && (
          <FilterChips options={views} value={c.view} onChange={c.setView} label={text.page} />
        )}
        <FilterChips
          options={devices}
          value={c.device}
          onChange={c.setDevice}
          label={text.desktop}
        />
      </div>
      <button
        type="button"
        onClick={c.full ? c.closeFull : c.openFull}
        className={`${BUTTON} border-ink hover:bg-ink hover:text-white`}
      >
        {c.full ? text.close : `⛶ ${text.full}`}
      </button>
    </div>
  )

  return (
    <div className="grid gap-4">
      {toolbar}
      <AdminSiteBody tenant={tenant} view={c.view} device={c.device} className="h-[34rem]" />
      <div className="flex flex-col gap-2">
        <p className="text-xs font-semibold tracking-wide text-muted uppercase">
          {text.sections} · {tenant.kind === 'blanca' ? text.byPlan(planName) : text.byModules}
        </p>
        <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
          {sections.map((id) => {
            const module = tenant.kind === 'modular' ? SECTION_MODULE[id] : undefined
            return (
              <li
                key={id}
                className={`rounded-full px-2.5 py-1 text-xs ${module ? 'bg-blue/10 font-semibold text-blue-strong' : 'bg-mist text-muted'}`}
              >
                {clientSite.sectionLabels[id]}
                {module && ` · ${text.fromModule} ${moduleName(module)}`}
              </li>
            )
          })}
          {hasChat(site) && (
            <li className="rounded-full bg-blue/10 px-2.5 py-1 text-xs font-semibold text-blue-strong">
              {text.chat} · {text.fromModule} {moduleName('ai_agents')}
            </li>
          )}
        </ul>
      </div>
      {c.full && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={text.label(tenant.name)}
          className="fixed inset-0 z-[90] flex flex-col gap-4 bg-[rgba(10,10,11,0.92)] p-4 backdrop-blur-sm animate-[fade-in_200ms_ease-out_both] sm:p-6"
        >
          <div className="rounded-lg bg-white p-3 text-ink">{toolbar}</div>
          <AdminSiteBody
            tenant={tenant}
            view={c.view}
            device={c.device}
            className="min-h-0 flex-1"
          />
        </div>
      )}
    </div>
  )
}
