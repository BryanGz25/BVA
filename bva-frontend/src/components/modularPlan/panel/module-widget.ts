import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { modularPlan } from '../../../content/es'

/**
 * Tarjeta de un módulo dentro del panel de ejemplo: cifra clave, últimos movimientos y un botón
 * para probarlo. Al usarlo, la cifra cambia y aparece un movimiento nuevo arriba.
 */
@Component({
  selector: 'bva-module-widget',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-zone]': 'id()',
    '[class]': '"relative flex flex-col gap-3 rounded-md border bg-(--panel-card) p-4 animate-[rise_480ms_var(--ease-brand)_both] transition-[border-color,box-shadow] duration-520 ease-brand " + (fresh() ? "border-(--pv-accent) shadow-[0_0_0_4px_color-mix(in_srgb,var(--pv-accent)_22%,transparent)]" : "border-(--panel-line)")',
  },
  template: `
    <div class="flex items-start justify-between gap-3">
      <p class="m-0 font-semibold">{{ name() }}</p>
      @if (fresh()) {
        <span class="shrink-0 animate-[fade-in_200ms_ease-out_both] rounded-full bg-(--pv-accent) px-2 py-0.5 text-[0.6rem] font-bold tracking-[0.08em] text-(--pv-on-accent) uppercase">{{ text.justOn }}</span>
      }
    </div>
    <div class="flex flex-col">
      @for (k of [metricValue()]; track k) {
        <span class="inline-block animate-[rise_320ms_var(--ease-brand)_both] font-display text-[1.5rem] leading-none font-extrabold">{{ k }}</span>
      }
      <span class="text-[0.75rem] text-(--panel-muted)">{{ metricLabel() }}</span>
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 border-t border-(--panel-line) p-0 pt-3">
      @for (row of rows(); track row; let i = $index) {
        <li [class]="'flex items-center gap-2 text-[0.8rem] text-(--panel-muted) ' + (i === 0 ? 'animate-[fade-in_300ms_ease-out_both]' : '')">
          <span aria-hidden="true" class="size-1.5 shrink-0 rounded-full bg-(--pv-accent)"></span>
          <span class="truncate">{{ row }}</span>
        </li>
      }
    </ul>
    <button
      type="button"
      (click)="try.emit(id())"
      [disabled]="maxed()"
      class="mt-auto min-h-9 cursor-pointer self-start rounded-full bg-(--pv-accent) px-3.5 text-[0.75rem] font-bold text-(--pv-on-accent) transition-[filter,transform] duration-160 hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
    >{{ actionLabel() }}</button>
  `,
})
export class ModuleWidget {
  readonly id = input.required<string>()
  readonly name = input.required<string>()
  readonly metricLabel = input.required<string>()
  readonly metricValue = input.required<string>()
  readonly rows = input.required<readonly string[]>()
  readonly actionLabel = input.required<string>()
  /** Ya se probó el máximo de veces. */
  readonly maxed = input(false)
  /** Recién activado: se resalta un momento. */
  readonly fresh = input(false)
  readonly try = output<string>()
  protected readonly text = modularPlan.panel
}
