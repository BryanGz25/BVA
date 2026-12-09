type Tab<T extends string> = { id: T; label: string; group?: string }

type Props<T extends string> = {
  tabs: readonly Tab<T>[]
  active: T
  onSelect: (id: T) => void
  label: string
}

/**
 * Menú de secciones de un panel (BVA o cliente). Queda fijo bajo la barra del panel mientras el
 * contenido se desplaza: columna lateral en pantallas grandes, fila deslizable en celular.
 * Con `group`, la columna lateral muestra un título antes de cada grupo (en celular se omiten).
 * La sección activa usa el color de acento (azul de BVA o el color de marca del cliente).
 */
export default function AdminSidebar<T extends string>({
  tabs,
  active,
  onSelect,
  label,
}: Props<T>) {
  return (
    <nav
      aria-label={label}
      className="sticky top-[calc(var(--spacing-header)+var(--spacing-panelbar))] z-20 -mx-gutter bg-canvas/90 px-gutter py-2 backdrop-blur-md transition-colors duration-300 lg:top-[calc(var(--spacing-header)+var(--spacing-panelbar)+1.5rem)] lg:mx-0 lg:max-h-[calc(100dvh-var(--spacing-header)-var(--spacing-panelbar)-3rem)] lg:self-start lg:overflow-y-auto lg:bg-transparent lg:px-0 lg:py-0 lg:backdrop-blur-none"
    >
      <ul className="flex gap-1 overflow-x-auto rounded-xl border border-edge bg-surface/90 p-2 shadow-[0_1px_2px_rgb(0_0_0/0.04)] backdrop-blur transition-colors duration-300 lg:flex-col">
        {tabs.map((t, i) => {
          const on = active === t.id
          const heading = t.group !== tabs[i - 1]?.group ? t.group : undefined
          return (
            <li key={t.id} className="shrink-0">
              {heading && (
                <p className="hidden px-3 pt-3 pb-1 text-xs font-semibold tracking-wide text-dim uppercase lg:block">
                  {heading}
                </p>
              )}
              <button
                type="button"
                aria-current={on ? 'page' : undefined}
                onClick={() => onSelect(t.id)}
                className={`relative flex min-h-10 w-full cursor-pointer items-center rounded-md px-3 text-left text-sm font-semibold transition-all duration-200 ${
                  on
                    ? 'bg-accent text-accent-contrast shadow-[0_6px_16px_-8px_rgb(var(--accent-rgb)/0.8)]'
                    : 'text-dim hover:bg-subtle hover:text-fg'
                }`}
              >
                {t.label}
              </button>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
