import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'

export type FilterOption = { id: string; label: string; count?: number }

/**
 * Botones de filtro en pastillas, con su cantidad opcional. Se usan en el sitio (galería y
 * agentes) y en los paneles; los colores vienen de los tokens del tema (claro u oscuro).
 */
@Component({
  selector: 'bva-filter-chips',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'group', '[attr.aria-label]': 'label()', class: 'flex flex-wrap gap-2' },
  template: `
    @for (o of options(); track o.id) {
      <button
        type="button"
        [attr.aria-pressed]="value() === o.id"
        (click)="changed.emit(o.id)"
        [class]="
          'min-h-9 cursor-pointer rounded-full border px-3 text-xs font-semibold transition-colors ' +
          (value() === o.id ? 'border-fg bg-fg text-surface' : 'border-edge bg-surface text-dim hover:text-fg')
        "
      >
        {{ o.label }}
        @if (o.count !== undefined) {
          <span class="ml-1.5 opacity-70">{{ o.count }}</span>
        }
      </button>
    }
  `,
})
export class FilterChips {
  readonly options = input.required<readonly FilterOption[]>()
  readonly value = input.required<string>()
  readonly label = input.required<string>()
  readonly changed = output<string>()
}
