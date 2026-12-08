import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { panel } from '../../content/es'

/** Carga, error con «Reintentar» o vacío: los mismos estados en todo el panel. */
@Component({
  selector: 'bva-panel-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (loading()) {
      <div aria-busy="true" class="grid gap-2">
        @for (i of rows; track i) {
          <span class="skeleton h-10 rounded-md"></span>
        }
      </div>
    } @else if (error()) {
      <div role="alert" class="flex flex-wrap items-center gap-3 rounded-md bg-[rgba(196,35,31,0.06)] p-4 text-sm text-error">
        {{ errorText() }}
        <button type="button" (click)="retry.emit()" class="cursor-pointer rounded-md border border-error px-3 py-1.5 font-semibold hover:bg-surface">{{ text.retry }}</button>
      </div>
    } @else if (empty()) {
      <p class="rounded-md border border-dashed border-edge p-6 text-center text-sm text-dim">{{ emptyText() }}</p>
    }
  `,
})
export class PanelState {
  readonly loading = input.required<boolean>()
  readonly error = input.required<boolean | string>()
  readonly empty = input(false)
  readonly emptyText = input('')
  readonly retry = output<void>()
  protected readonly rows = [0, 1, 2]
  protected readonly text = panel
  protected errorText = () => (typeof this.error() === 'string' ? (this.error() as string) : panel.error)
}
