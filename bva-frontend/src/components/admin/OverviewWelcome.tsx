import { ArrowRight } from 'lucide-react'
import { PANEL_ICONS } from '../../config/panelIcons'
import { dayPart, longToday } from '../../utils/adminMetrics'
import { adminLive } from '../../content/es'

const { welcome: text } = adminLive.overview

/** Cabecera del resumen: saludo según la hora, la fecha de hoy y accesos a las tareas de cada día. */
export default function OverviewWelcome({ onOpen }: { onOpen: (tab: string) => void }) {
  return (
    <section className="grid gap-5 rounded-xl border border-edge bg-surface p-5 shadow-sm transition-colors duration-300 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-center">
      <div className="grid gap-1">
        <p className="m-0 text-xs font-semibold tracking-wide text-dim uppercase first-letter:uppercase">{longToday()}</p>
        <h2 className="m-0 font-display text-2xl font-semibold text-balance">{text.greeting[dayPart()]}</h2>
        <p className="m-0 max-w-prose text-sm text-dim text-pretty">{text.lead}</p>
      </div>
      <nav aria-label={text.quickTitle} className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5 xl:w-[44rem]">
        {text.quick.map((item) => {
          const Icon = PANEL_ICONS[item.tab]
          return (
            <button
              key={item.tab}
              type="button"
              onClick={() => onOpen(item.tab)}
              className="group grid gap-1 rounded-lg border border-edge bg-subtle/40 p-3 text-left transition hover:border-blue/50 hover:bg-subtle focus-visible:outline-2 focus-visible:outline-blue active:scale-[0.97]"
            >
              <span className="flex items-center justify-between text-blue-strong dark:text-blue-soft">
                {Icon && <Icon aria-hidden="true" className="size-4" />}
                <ArrowRight aria-hidden="true" className="size-3.5 opacity-0 transition-opacity group-hover:opacity-100" />
              </span>
              <span className="text-sm font-semibold">{item.label}</span>
              <span className="text-xs leading-snug text-dim">{item.hint}</span>
            </button>
          )
        })}
      </nav>
    </section>
  )
}
