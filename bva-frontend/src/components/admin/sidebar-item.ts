import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { LucideDynamicIcon } from '@lucide/angular'
import { PANEL_ICONS } from '../../config/panelIcons'

/** Un botón del menú de secciones, con su ícono. La sección activa usa el color de acento. */
@Component({
  selector: 'bva-sidebar-item',
  imports: [LucideDynamicIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <button
      type="button"
      [attr.aria-current]="on() ? 'page' : null"
      (click)="selected.emit()"
      [class]="
        'relative flex w-full cursor-pointer items-center gap-2.5 rounded-md px-3 text-left text-sm font-semibold transition-all duration-200 ' +
        (compact() ? 'min-h-8 ' : 'min-h-10 ') +
        (on() ? 'bg-accent text-accent-contrast shadow-[0_6px_16px_-8px_rgb(var(--accent-rgb)/0.8)]' : 'text-dim hover:bg-subtle hover:text-fg')
      "
    >
      @if (icon(); as i) {
        <svg [lucideIcon]="i" aria-hidden="true" [class]="'size-4 shrink-0 ' + (on() ? '' : 'opacity-70')"></svg>
      }
      <span class="min-w-0 py-1 leading-tight">{{ label() }}</span>
    </button>
  `,
})
export class SidebarItem {
  readonly id = input.required<string>()
  readonly label = input.required<string>()
  readonly on = input(false)
  readonly compact = input(false)
  readonly selected = output<void>()
  protected readonly icon = computed(() => PANEL_ICONS[this.id()])
}
