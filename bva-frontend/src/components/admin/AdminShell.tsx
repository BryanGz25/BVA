import type { ReactNode } from 'react'
import { adminLive } from '../../content/es'

/** Menú de secciones del panel y el contenido de la sección activa (demostración y datos reales). */
export default function AdminShell({
  tabs,
  current,
  onTab,
  children,
}: {
  tabs: readonly { id: string; label: string }[]
  current: string
  onTab: (id: string) => void
  children: ReactNode
}) {
  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[14rem_1fr]">
      <nav aria-label={adminLive.nav} className="flex gap-2 overflow-x-auto lg:flex-col">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-current={current === t.id ? 'page' : undefined}
            onClick={() => onTab(t.id)}
            className={`min-h-11 shrink-0 cursor-pointer rounded-md px-4 text-left text-sm font-semibold transition-colors ${
              current === t.id ? 'bg-blue text-white' : 'text-muted-on-dark hover:bg-ink-soft hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>
      <div className="min-w-0">{children}</div>
    </div>
  )
}
