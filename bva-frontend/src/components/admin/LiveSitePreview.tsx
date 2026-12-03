import type { CSSProperties } from 'react'
import BrowserWindow from '../ui/BrowserWindow'
import PreviewSite from '../clientSite/PreviewSite'
import { FilterChips } from './AdminCard'
import { admin, adminLive, clientSite, modularPlan } from '../../content/es'
import { tenantSiteUrl } from '../../routing/paths'
import type { ApiTenant } from '../../services/adminTenantService'
import { fontFamily, previewTheme } from '../../utils/blankPreview'
import { SECTION_MODULE, hasChat, sectionsFor, siteFromPublic } from '../../utils/siteModel'
import { useSitePreviewControls, type PreviewDevice } from '../../hooks/useSitePreviewControls'

const { preview: text } = admin
const { site: siteText } = adminLive.detail
const BUTTON = 'inline-flex min-h-9 cursor-pointer items-center rounded-md border px-3 text-xs font-semibold transition-colors'

const moduleName = (key: string) => modularPlan.modules.find((m) => m.id === key)?.name ?? key

/**
 * La página real de una empresa dentro del super administrador, con los mismos componentes que su
 * página pública (/sitio/:slug): blanca si no tiene módulos, modular si tiene. Computadora o celular,
 * pantalla completa y la lista de secciones con el módulo que agrega cada una.
 */
export default function LiveSitePreview({ tenant, modules }: { tenant: ApiTenant; modules: readonly string[] }) {
  const c = useSitePreviewControls()
  const site = siteFromPublic({ ...tenant, modules, promotions: [] })
  const sections = sectionsFor(site)
  const modular = site.kind === 'modular'
  const live = tenant.status === 'active' || tenant.status === 'trial'
  const theme = previewTheme(site.draft.color)
  const vars = { '--pv-accent': theme.accent, '--pv-on-accent': theme.onAccent, '--pv-font': fontFamily(site.draft.font) } as CSSProperties
  const devices: { id: PreviewDevice; label: string }[] = [
    { id: 'computadora', label: text.desktop },
    { id: 'celular', label: text.mobile },
  ]
  const width = c.device === 'celular' ? 'w-[min(390px,100%)]' : 'w-full'

  const toolbar = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${modular ? 'bg-blue/10 text-blue-strong' : 'bg-subtle text-dim'}`}>
          {modular ? siteText.kindModular : siteText.kindBlank}
        </span>
        <FilterChips options={devices} value={c.device} onChange={c.setDevice} label={text.desktop} />
      </div>
      <div className="flex flex-wrap gap-2">
        <a href={tenantSiteUrl(tenant.slug)} target="_blank" rel="noopener noreferrer" className={`${BUTTON} border-line text-fg no-underline hover:border-fg`}>
          {siteText.open} ↗
        </a>
        <button type="button" onClick={c.full ? c.closeFull : c.openFull} className={`${BUTTON} border-fg hover:bg-fg hover:text-surface`}>
          {c.full ? text.close : `⛶ ${text.full}`}
        </button>
      </div>
    </div>
  )

  const body = (className: string) => (
    <div style={vars} className={`flex flex-col ${className}`}>
      <BrowserWindow url={`${tenant.slug}.bva.cr`} label={text.label(tenant.name)} live={live} className={`transition-[width] duration-520 ${width}`}>
        <PreviewSite key={`${tenant.id}-${modules.join()}-${tenant.primaryColor}`} site={site} logoUrl={tenant.logoUrl} coverUrl={null} zone={null} stepLabel="" />
      </BrowserWindow>
    </div>
  )

  return (
    <div className="grid gap-4">
      <p className="text-sm text-dim">{modular ? siteText.modular : siteText.blank}</p>
      {!live && <p className="rounded-md bg-subtle px-3 py-2 text-sm font-semibold">{siteText.off}</p>}
      {toolbar}
      {body('h-136')}
      <div className="flex flex-col gap-2">
        <p className="text-xs font-semibold tracking-wide text-dim uppercase">
          {text.sections} · {modular ? text.byModules : text.byPlan('Negocio')}
        </p>
        <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
          {sections.map((id) => {
            const module = modular ? SECTION_MODULE[id] : undefined
            return (
              <li key={id} className={`rounded-full px-2.5 py-1 text-xs ${module ? 'bg-blue/10 font-semibold text-blue-strong' : 'bg-subtle text-dim'}`}>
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
          className="fixed inset-0 z-90 flex flex-col gap-4 bg-[rgba(10,10,11,0.92)] p-4 backdrop-blur-sm animate-[fade-in_200ms_ease-out_both] sm:p-6"
        >
          <div className="rounded-lg bg-surface p-3 text-fg">{toolbar}</div>
          {body('min-h-0 flex-1')}
        </div>
      )}
    </div>
  )
}
