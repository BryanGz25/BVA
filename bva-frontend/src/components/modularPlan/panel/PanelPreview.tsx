import { useRef } from 'react'
import BrowserWindow from '../../ui/BrowserWindow'
import ModuleWidget from './ModuleWidget'
import { usePreviewFocus } from '../../../hooks/usePreviewFocus'
import { modularPlan } from '../../../content/es'
import { formatColones } from '../../../utils/modularPlan'

type PanelPreviewProps = {
  business: string | null
  active: readonly string[]
  lastActivated: string | null
  total: number
}

const { panel, guide } = modularPlan

/**
 * Panel de administración de ejemplo: en el menú y en el tablero aparecen solo los módulos
 * activos. Al encender uno, se agrega con una animación y el panel se desplaza hasta él.
 */
export default function PanelPreview({ business, active, lastActivated, total }: PanelPreviewProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  usePreviewFocus(scrollRef, lastActivated, { resetWithoutZone: false })
  const modules = modularPlan.modules.filter((m) => active.includes(m.id))
  const label = modularPlan.businesses.find((b) => b.id === business)?.label ?? panel.business

  return (
    <div className="flex h-full min-h-0 flex-col">
      <BrowserWindow url={panel.url(business ?? 'mi-negocio')} label={panel.label} scrollRef={scrollRef} live={active.length > 0} className="w-full">
        <div className="@container flex min-h-full bg-mist text-ink select-text">
          <aside className="hidden w-52 shrink-0 flex-col gap-1 bg-ink p-4 text-[0.85rem] text-muted-on-dark @2xl:flex">
            <p className="mb-3 truncate font-display text-[0.95rem] font-bold text-white">{label}</p>
            <span className="rounded-sm bg-[rgba(255,255,255,0.08)] px-3 py-2 text-white">{panel.home}</span>
            {modules.map((m) => (
              <span key={m.id} className="truncate rounded-sm px-3 py-2 animate-[fade-in_300ms_ease-out_both]">
                {m.name}
              </span>
            ))}
          </aside>
          <div className="flex min-w-0 flex-1 flex-col gap-4 p-4 @2xl:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="m-0 font-display text-[1.25rem] font-bold">{panel.home}</p>
              <span className="rounded-full bg-white px-3 py-1 text-[0.75rem] font-semibold text-muted shadow-sm">
                {guide.modulesCount(modules.length)} · {formatColones(total)} {guide.perMonth}
              </span>
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-1 @2xl:hidden" aria-hidden="true">
              {modules.map((m) => (
                <span key={m.id} className="shrink-0 rounded-full bg-ink px-3 py-1 text-[0.7rem] font-semibold text-white">
                  {m.name}
                </span>
              ))}
            </div>
            <div className="grid grid-cols-1 gap-3 @lg:grid-cols-2 @4xl:grid-cols-3">
              <ModuleWidget id="base" name={panel.base} metric={panel.baseMetric} sample={[panel.baseSummary]} muted />
              {modules.map((m) => (
                <ModuleWidget key={m.id} id={m.id} name={m.name} metric={m.metric} sample={m.sample} fresh={m.id === lastActivated} />
              ))}
            </div>
            {modules.length === 0 && (
              <p className="rounded-md border border-dashed border-[#a1a1aa] p-6 text-center text-[0.9rem] text-muted">{panel.empty}</p>
            )}
          </div>
        </div>
      </BrowserWindow>
    </div>
  )
}
