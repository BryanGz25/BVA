import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'

export type SidebarTab = { id: string; label: string; group?: string }

/**
 * Menú de secciones de un panel (BVA o cliente). Queda fijo bajo la barra del panel mientras el
 * contenido se desplaza: columna lateral en pantallas grandes, fila deslizable en celular.
 * Con `group`, la columna lateral muestra un título antes de cada grupo (en celular se omiten).
 * La sección activa usa el color de acento (azul de BVA o el color de marca del cliente).
 */
@Component({
  selector: 'bva-admin-sidebar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class:
      'sticky top-[calc(var(--spacing-header)+var(--spacing-panelbar))] z-20 -mx-gutter block bg-canvas/90 px-gutter py-2 backdrop-blur-md transition-colors duration-300 lg:top-[calc(var(--spacing-header)+var(--spacing-panelbar)+1.5rem)] lg:mx-0 lg:max-h-[calc(100dvh-var(--spacing-header)-var(--spacing-panelbar)-3rem)] lg:self-start lg:overflow-y-auto lg:bg-transparent lg:px-0 lg:py-0 lg:backdrop-blur-none',
  },
  template: `
    <nav [attr.aria-label]="label()">
      <ul class="flex gap-1 overflow-x-auto rounded-lg border border-edge bg-surface p-2 shadow-sm transition-colors duration-300 lg:flex-col">
        @for (t of tabs(); track t.id; let i = $index) {
          <li class="shrink-0">
            @if (t.group !== tabs()[i - 1]?.group && t.group) {
              <p class="hidden px-3 pt-3 pb-1 text-xs font-semibold tracking-wide text-dim uppercase lg:block">{{ t.group }}</p>
            }
            <button
              type="button"
              [attr.aria-current]="active() === t.id ? 'page' : null"
              (click)="selected.emit(t.id)"
              [class]="'relative flex min-h-10 w-full cursor-pointer items-center rounded-md px-3 text-left text-sm font-semibold transition-all duration-200 ' + (active() === t.id ? 'bg-accent text-accent-contrast shadow-sm' : 'text-dim hover:bg-subtle hover:text-fg')"
            >{{ t.label }}</button>
          </li>
        }
      </ul>
    </nav>
  `,
})
export class AdminSidebar {
  readonly tabs = input.required<readonly SidebarTab[]>()
  readonly active = input.required<string>()
  readonly label = input.required<string>()
  readonly selected = output<string>()
}
