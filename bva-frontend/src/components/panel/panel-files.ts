import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { PanelState } from './panel-state'
import { FileRow } from './file-row'
import { BTN_MAIN, Feedback, Pager } from '../admin/live-ui'
import { useTenantFiles } from '../../hooks/useTenantFiles'
import { FILE_ACCEPT } from '../../utils/tenantFiles'
import type { TenantRole } from '../../services/tenantPanelService'
import { panel } from '../../content/es'

/** Archivos de la empresa (módulo de agentes de IA). Cada rol ve solo las acciones que tiene. */
@Component({
  selector: 'bva-panel-files',
  imports: [AdminCard, PanelState, FileRow, Feedback, Pager],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      @if (f.rights().upload) {
        <label [class]="main + ' mb-4 inline-flex w-fit items-center ' + (f.action.busy() ? 'pointer-events-none opacity-60' : '')">
          {{ f.action.busy() ? text.uploading : text.choose }}
          <input type="file" [accept]="accept" class="sr-only" [disabled]="f.action.busy()" (change)="picked($event)" />
        </label>
      } @else {
        <p class="mb-4 rounded-md bg-subtle p-3 text-sm">{{ text.viewerNote }}</p>
      }
      <div aria-live="polite" class="mb-3"><bva-feedback [state]="f.action.state()" /></div>
      <bva-panel-state [loading]="f.loading()" [error]="f.error()" [empty]="!f.items().length" [emptyText]="text.empty" (retry)="f.reload()" />
      @if (!f.loading() && !f.error() && f.items().length > 0) {
        <ul class="m-0 grid list-none gap-2 p-0">
          @for (file of f.items(); track file.id) {
            <li class="contents">
              <bva-file-row
                [file]="file"
                [canDownload]="f.rights().download"
                [canRemove]="f.rights().remove"
                [busy]="f.action.busy()"
                [downloading]="f.downloading() === file.id"
                [asking]="f.asking()?.id === file.id"
                (download)="f.download(file)"
                (ask)="f.ask(file)"
                (confirmed)="f.confirmRemove()"
                (cancelled)="f.cancel()"
              />
            </li>
          }
        </ul>
      }
      <bva-pager [page]="f.page()" [pages]="f.pages()" (changed)="f.setPage($event)" />
    </bva-admin-card>
  `,
})
export class PanelFiles {
  readonly role = input.required<TenantRole>()
  protected readonly text = panel.files
  protected readonly main = BTN_MAIN
  protected readonly accept = FILE_ACCEPT
  protected readonly f = useTenantFiles(() => this.role())
  protected picked(event: Event) {
    const input = event.target as HTMLInputElement
    void this.f.upload(input.files?.[0])
    // Así se puede volver a elegir el mismo archivo después de un error.
    input.value = ''
  }
}
