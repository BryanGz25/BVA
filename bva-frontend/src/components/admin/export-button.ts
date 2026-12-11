import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { BTN_LINE } from './live-ui'
import { useCsvExport } from '../../hooks/useAdminTools'
import type { ExportKind } from '../../services/adminInsightsService'
import { adminLive } from '../../content/es'

/** Descarga la tabla completa en CSV (para Excel). */
@Component({
  selector: 'bva-export-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex items-center gap-2' },
  template: `
    <button type="button" [disabled]="csv.busy()" (click)="csv.run()" [class]="line + ' inline-flex items-center gap-1.5'">
      <svg aria-hidden="true" viewBox="0 0 16 16" class="size-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
        <path d="M8 2v8m0 0 3-3m-3 3L5 7M2.5 12.5v1h11v-1" />
      </svg>
      {{ csv.busy() ? text.busy : (label() ?? text.button) }}
    </button>
    @if (csv.failed()) {
      <span role="alert" class="text-xs text-error">{{ text.failed }}</span>
    }
  `,
})
export class ExportButton {
  readonly kind = input.required<ExportKind>()
  readonly label = input<string>()
  protected readonly text = adminLive.export
  protected readonly line = BTN_LINE
  protected readonly csv = useCsvExport(() => this.kind())
}
