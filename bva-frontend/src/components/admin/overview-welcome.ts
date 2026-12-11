import { ChangeDetectionStrategy, Component, output } from '@angular/core'
import { LucideArrowRight, LucideDynamicIcon } from '@lucide/angular'
import { PANEL_ICONS } from '../../config/panelIcons'
import { dayPart, longToday } from '../../utils/adminMetrics'
import { adminLive } from '../../content/es'

/** Cabecera del resumen: saludo según la hora, la fecha de hoy y accesos a las tareas de cada día. */
@Component({
  selector: 'bva-overview-welcome',
  imports: [LucideArrowRight, LucideDynamicIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'grid gap-5 rounded-xl border border-edge bg-surface p-5 shadow-sm transition-colors duration-300 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-center',
  },
  template: `
    <div class="grid gap-1">
      <p class="m-0 text-xs font-semibold tracking-wide text-dim uppercase first-letter:uppercase">{{ today }}</p>
      <h2 class="m-0 font-display text-2xl font-semibold text-balance">{{ text.greeting[part] }}</h2>
      <p class="m-0 max-w-prose text-sm text-pretty text-dim">{{ text.lead }}</p>
    </div>
    <nav [attr.aria-label]="text.quickTitle" class="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:w-[44rem] xl:grid-cols-5">
      @for (item of text.quick; track item.tab) {
        <button
          type="button"
          (click)="opened.emit(item.tab)"
          class="group grid cursor-pointer gap-1 rounded-lg border border-edge bg-subtle/40 p-3 text-left transition hover:border-blue/50 hover:bg-subtle focus-visible:outline-2 focus-visible:outline-blue active:scale-[0.97]"
        >
          <span class="flex items-center justify-between text-blue-strong dark:text-blue-soft">
            @if (icons[item.tab]; as icon) {
              <svg [lucideIcon]="icon" aria-hidden="true" class="size-4"></svg>
            }
            <svg lucideArrowRight aria-hidden="true" class="size-3.5 opacity-0 transition-opacity group-hover:opacity-100"></svg>
          </span>
          <span class="text-sm font-semibold">{{ item.label }}</span>
          <span class="text-xs leading-snug text-dim">{{ item.hint }}</span>
        </button>
      }
    </nav>
  `,
})
export class OverviewWelcome {
  readonly opened = output<string>()
  protected readonly text = adminLive.overview.welcome
  protected readonly icons = PANEL_ICONS
  protected readonly today = longToday()
  protected readonly part = dayPart()
}
