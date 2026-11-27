import PreviewLogo from '../../ui/PreviewLogo'
import { modularPlan, type PlanModule } from '../../../content/es'

type PanelSidebarProps = { name: string; logoUrl: string | null; modules: readonly PlanModule[] }

/** Menú lateral del panel: logo y nombre del negocio, Inicio y solo los módulos activos. */
export default function PanelSidebar({ name, logoUrl, modules }: PanelSidebarProps) {
  return (
    <aside className="hidden w-52 shrink-0 flex-col gap-1 bg-(--panel-side) p-4 text-[0.85rem] text-(--panel-side-muted) @2xl:flex">
      <div className="mb-3 flex min-w-0 items-center gap-2.5">
        <PreviewLogo name={name} url={logoUrl} shape="square" size={32} />
        <p className="m-0 truncate font-display text-[0.95rem] font-bold text-(--panel-side-text)">
          {name}
        </p>
      </div>
      <span className="rounded-sm bg-(--pv-accent) px-3 py-2 font-semibold text-(--pv-on-accent)">
        {modularPlan.panel.home}
      </span>
      {modules.map((m) => (
        <span
          key={m.id}
          className="truncate rounded-sm px-3 py-2 animate-[fade-in_300ms_ease-out_both]"
        >
          {m.name}
        </span>
      ))}
    </aside>
  )
}
