import { useRef, type CSSProperties } from 'react'
import BrowserWindow from '../../ui/BrowserWindow'
import ModuleWidget from './ModuleWidget'
import PanelSidebar from './PanelSidebar'
import { usePreviewFocus } from '../../../hooks/usePreviewFocus'
import { modularPlan, pricing } from '../../../content/es'
import { MAX_DEMO_USES, demoRows, displayName, formatMetric, panelPalette, type PlanState } from '../../../utils/modularPlan'
import { slugify } from '../../../utils/blankPreview'
import { formatColones, type ModularQuote } from '../../../utils/pricing'

type PanelPreviewProps = {
  state: PlanState
  quote: ModularQuote
  logoUrl: string | null
  uses: Record<string, number>
  onTry: (id: string) => void
}

const { panel, guide } = modularPlan

/**
 * Panel de administración de ejemplo con la marca del cliente. Solo aparecen los módulos activos;
 * cada tarjeta se puede probar (agendar, cobrar, facturar…) y su cifra cambia al momento.
 */
export default function PanelPreview({ state, quote, logoUrl, uses, onTry }: PanelPreviewProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  usePreviewFocus(scrollRef, state.lastActivated, { resetWithoutZone: false })
  const modules = modularPlan.modules.filter((m) => state.active.includes(m.id))
  const name = displayName(state)
  const baseUses = uses.base ?? 0

  return (
    <div className="flex h-full min-h-0 flex-col">
      <BrowserWindow url={panel.url(slugify(name))} label={panel.label} scrollRef={scrollRef} live={modules.length > 0} className="w-full">
        <div
          style={panelPalette(state.panelStyle) as CSSProperties}
          className="@container flex min-h-full bg-(--panel-bg) text-(--panel-text) transition-colors duration-[520ms] select-text"
        >
          <PanelSidebar name={name} logoUrl={logoUrl} modules={modules} />
          <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 @2xl:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="m-0 font-display text-[1.25rem] font-bold">{panel.home}</p>
              <span key={quote.perMonth} className="rounded-full bg-(--panel-card) px-3 py-1 text-[0.75rem] font-semibold text-(--panel-muted) shadow-sm animate-[fade-in_300ms_ease-out_both]">
                {guide.modulesCount(modules.length)} · {formatColones(quote.perMonth)} {pricing.perMonth}
              </span>
            </div>
            <p className="m-0 text-[0.8rem] text-(--panel-muted)">{panel.tryHint}</p>
            <div className="grid grid-cols-1 gap-3 @lg:grid-cols-2 @4xl:grid-cols-3">
              <ModuleWidget
                id="base"
                name={panel.base}
                metricLabel={panel.baseMetric.label}
                metricValue={formatMetric(panel.baseMetric, baseUses, panel.baseAction.delta)}
                rows={demoRows(panel.baseAction, panel.baseSample, baseUses)}
                actionLabel={panel.baseAction.label}
                onTry={onTry}
                maxed={baseUses >= MAX_DEMO_USES}
              />
              {modules.map((m) => {
                const n = uses[m.id] ?? 0
                return (
                  <ModuleWidget
                    key={m.id}
                    id={m.id}
                    name={m.name}
                    metricLabel={m.metric.label}
                    metricValue={formatMetric(m.metric, n, m.action.delta)}
                    rows={demoRows(m.action, m.sample, n)}
                    actionLabel={m.action.label}
                    onTry={onTry}
                    maxed={n >= MAX_DEMO_USES}
                    fresh={m.id === state.lastActivated}
                  />
                )
              })}
            </div>
            {modules.length === 0 && (
              <p className="rounded-md border border-dashed border-(--panel-line) p-6 text-center text-[0.9rem] text-(--panel-muted)">{panel.empty}</p>
            )}
          </div>
        </div>
      </BrowserWindow>
    </div>
  )
}
