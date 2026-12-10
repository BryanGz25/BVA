import { useId } from 'react'
import { ChevronDown } from 'lucide-react'
import SidebarItem from './SidebarItem'
import { PANEL_ICONS } from '../../config/panelIcons'
import { useSidebarMenu } from '../../hooks/useSidebarMenu'
import { groupTabs, type SidebarTab } from '../../utils/sidebarGroups'
import { sidebar as text } from '../../content/es'

type Props<T extends string> = {
  tabs: readonly SidebarTab<T>[]
  active: T
  onSelect: (id: T) => void
  label: string
}

const HEADING = 'px-3 pt-2 pb-1 text-xs font-semibold tracking-wide text-dim uppercase'

/**
 * Menú de secciones de un panel (BVA o cliente), fijo bajo la barra del panel. En computadora los
 * grupos arrancan abiertos y cada uno se puede cerrar (vuelve a abrirse al entrar a una de sus
 * secciones); en celular un botón despliega la cuadrícula con todas las secciones, sin deslizar.
 * La sección activa usa el color de acento (azul de BVA o el color de marca del cliente).
 */
export default function AdminSidebar<T extends string>({ tabs, active, onSelect, label }: Props<T>) {
  const groups = groupTabs(tabs)
  const current = tabs.find((t) => t.id === active)
  const menu = useSidebarMenu(current?.group)
  const panelId = useId()
  const CurrentIcon = current ? PANEL_ICONS[current.id] : undefined
  const choose = (id: T) => {
    menu.closeMenu()
    onSelect(id)
  }
  return (
    <nav
      aria-label={label}
      onKeyDown={(e) => e.key === 'Escape' && menu.closeMenu()}
      className="sticky top-[calc(var(--spacing-header)+var(--spacing-panelbar))] z-20 -mx-gutter bg-canvas/90 px-gutter py-2 backdrop-blur-md transition-colors duration-300 lg:top-[calc(var(--spacing-header)+var(--spacing-panelbar)+1.5rem)] lg:mx-0 lg:max-h-[calc(100dvh-var(--spacing-header)-var(--spacing-panelbar)-3rem)] lg:self-start lg:overflow-y-auto lg:bg-transparent lg:px-0 lg:py-0 lg:backdrop-blur-none"
    >
      <div className="lg:hidden">
        <button
          type="button"
          aria-expanded={menu.menuOpen}
          aria-controls={panelId}
          onClick={menu.toggleMenu}
          className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-edge bg-surface/90 px-4 text-sm font-semibold shadow-sm transition-colors"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            {CurrentIcon && <CurrentIcon aria-hidden="true" className="size-4 shrink-0 text-accent" />}
            <span className="truncate">{current?.label}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1 text-xs text-dim">
            {text.sections}
            <ChevronDown aria-hidden="true" className={`size-4 transition-transform duration-200 ${menu.menuOpen ? 'rotate-180' : ''}`} />
          </span>
        </button>
        {menu.menuOpen && (
          <div id={panelId} className="mt-2 grid max-h-[calc(100dvh-var(--spacing-header)-var(--spacing-panelbar)-5rem)] gap-2 overflow-y-auto rounded-xl border border-edge bg-surface p-2 shadow-lg">
            {groups.map((g) => (
              <div key={g.group ?? g.items[0]!.id}>
                {g.group && <p className={`m-0 ${HEADING}`}>{g.group}</p>}
                <ul className="m-0 grid list-none grid-cols-2 gap-1 p-0 sm:grid-cols-3">
                  {g.items.map((t) => (
                    <li key={t.id}>
                      <SidebarItem id={t.id} label={t.label} on={t.id === active} onSelect={() => choose(t.id)} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
      <ul className="m-0 hidden list-none flex-col gap-0.5 rounded-xl border border-edge bg-surface/90 p-2 shadow-[0_1px_2px_rgb(0_0_0/0.04)] backdrop-blur transition-colors duration-300 lg:flex">
        {groups.map((g) => {
          const open = menu.isOpen(g.group)
          const hasActive = g.items.some((t) => t.id === active)
          return (
            <li key={g.group ?? g.items[0]!.id}>
              {g.group && (
                <button
                  type="button"
                  aria-expanded={open}
                  aria-label={text.group(g.group, g.items.length)}
                  onClick={() => menu.toggleGroup(g.group!)}
                  className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-md text-left hover:bg-subtle ${HEADING} ${hasActive && !open ? 'text-fg' : ''}`}
                >
                  <span className="flex items-center gap-2">
                    {g.group}
                    {hasActive && !open && <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />}
                  </span>
                  <span className="flex items-center gap-1 font-normal tracking-normal normal-case">
                    {!open && <span aria-hidden="true">{g.items.length}</span>}
                    <ChevronDown aria-hidden="true" className={`size-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
                  </span>
                </button>
              )}
              {open && (
                <ul className="m-0 grid list-none gap-0.5 p-0 pb-1">
                  {g.items.map((t) => (
                    <li key={t.id}>
                      <SidebarItem id={t.id} label={t.label} on={t.id === active} onSelect={() => choose(t.id)} compact />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
