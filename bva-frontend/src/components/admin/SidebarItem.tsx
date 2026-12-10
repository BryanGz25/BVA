import { PANEL_ICONS } from '../../config/panelIcons'

type Props = { id: string; label: string; on: boolean; onSelect: () => void; compact?: boolean }

/** Un botón del menú de secciones, con su ícono. La sección activa usa el color de acento. */
export default function SidebarItem({ id, label, on, onSelect, compact = false }: Props) {
  const Icon = PANEL_ICONS[id]
  return (
    <button
      type="button"
      aria-current={on ? 'page' : undefined}
      onClick={onSelect}
      className={`relative flex w-full cursor-pointer items-center gap-2.5 rounded-md px-3 text-left text-sm font-semibold transition-all duration-200 ${compact ? 'min-h-8' : 'min-h-10'} ${
        on ? 'bg-accent text-accent-contrast shadow-[0_6px_16px_-8px_rgb(var(--accent-rgb)/0.8)]' : 'text-dim hover:bg-subtle hover:text-fg'
      }`}
    >
      {Icon && <Icon aria-hidden="true" className={`size-4 shrink-0 ${on ? '' : 'opacity-70'}`} />}
      <span className="min-w-0 py-1 leading-tight">{label}</span>
    </button>
  )
}
