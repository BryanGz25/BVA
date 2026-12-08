import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { BTN_LINE, formatMoment } from '../admin/live-ui'
import type { TenantFile } from '../../services/filesService'
import { fileKind, formatBytes } from '../../utils/tenantFiles'
import { panel } from '../../content/es'

/** Un archivo: nombre, tipo, tamaño, quién lo subió y sus acciones según el rol. */
@Component({
  selector: 'bva-file-row',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-wrap items-center justify-between gap-3 rounded-md border border-edge bg-surface p-3 text-sm text-fg' },
  template: `
    <div class="flex min-w-0 flex-col gap-0.5">
      <span class="font-semibold wrap-break-word">{{ file().name }}</span>
      <span class="text-xs text-dim">{{ kind(file().mimeType) }} · {{ bytes(file().sizeBytes) }} · {{ file().uploadedBy ?? text.unknown }} · {{ moment(file().createdAt) }}</span>
    </div>
    @if (asking()) {
      <div role="alertdialog" [attr.aria-label]="text.confirm(file().name)" class="flex flex-wrap items-center gap-2">
        <span class="text-xs font-semibold">{{ text.confirm(file().name) }}</span>
        <button type="button" [class]="danger" [disabled]="busy()" (click)="confirmed.emit()">{{ text.yes }}</button>
        <button type="button" [class]="line" [disabled]="busy()" (click)="cancelled.emit()">{{ text.no }}</button>
      </div>
    } @else {
      <div class="flex flex-wrap gap-2">
        @if (canDownload()) {
          <button type="button" [class]="line" [disabled]="downloading()" (click)="download.emit()">{{ downloading() ? text.downloading : text.download }}</button>
        }
        @if (canRemove()) {
          <button type="button" [class]="line" [disabled]="busy()" (click)="ask.emit()">{{ text.remove }}</button>
        }
      </div>
    }
  `,
})
export class FileRow {
  readonly file = input.required<TenantFile>()
  readonly canDownload = input.required<boolean>()
  readonly canRemove = input.required<boolean>()
  readonly busy = input.required<boolean>()
  readonly downloading = input.required<boolean>()
  readonly asking = input.required<boolean>()
  readonly download = output<void>()
  readonly ask = output<void>()
  readonly confirmed = output<void>()
  readonly cancelled = output<void>()
  protected readonly text = panel.files
  protected readonly line = BTN_LINE
  protected readonly danger = 'min-h-9 cursor-pointer rounded-md border border-error bg-error px-3 text-xs font-semibold text-white'
  protected readonly kind = fileKind
  protected readonly bytes = formatBytes
  protected readonly moment = formatMoment
}
