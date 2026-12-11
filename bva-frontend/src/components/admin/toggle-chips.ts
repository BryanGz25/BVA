import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'

/** Pastillas de selección múltiple. Sin ninguna marcada y con `allLabel`, se entiende «todos». */
@Component({
  selector: 'bva-toggle-chips',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <fieldset class="m-0 grid gap-2 border-0 p-0">
      <legend class="mb-2 text-xs font-semibold">
        {{ label() }}
        @if (allLabel() && selected().length === 0) {
          <span class="ml-2 font-normal text-dim">· {{ allLabel() }}</span>
        }
      </legend>
      <div class="flex flex-wrap gap-2">
        @for (o of options(); track o.id) {
          @let on = selected().includes(o.id);
          <button
            type="button"
            [attr.aria-pressed]="on"
            (click)="toggled.emit(o.id)"
            [class]="'min-h-9 cursor-pointer rounded-full border px-3 text-xs font-semibold transition-all duration-200 ' +
              (on ? 'border-accent bg-accent text-accent-contrast shadow-sm' : 'border-edge bg-surface text-dim hover:border-fg/40 hover:text-fg')"
          >{{ o.label }}</button>
        }
      </div>
    </fieldset>
  `,
})
export class ToggleChips {
  readonly label = input.required<string>()
  readonly options = input.required<readonly { id: string; label: string }[]>()
  readonly selected = input.required<readonly string[]>()
  /** Texto cuando no hay ninguno marcado (significa «todos»). */
  readonly allLabel = input<string>()
  readonly toggled = output<string>()
}
