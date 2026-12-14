import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { AdminCard, Badge } from './admin-card'
import { LiveRequestDetail } from './live-request-detail'
import { PanelState } from '../panel/panel-state'
import { BTN_LINE, Pager, SelectField, formatMoment } from './live-ui'
import { useAdminRequests } from '../../hooks/useAdminCrm'
import { adminLive } from '../../content/es'

/** Bandeja real de solicitudes: filtro por estado y gestión (estado y notas) de cada una. */
@Component({
  selector: 'bva-live-requests',
  imports: [AdminCard, Badge, LiveRequestDetail, PanelState, Pager, SelectField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      <div class="mb-4 flex">
        <bva-select-field [label]="text.filter" [value]="r.status()" (changed)="r.filter($event)">
          <option value="">{{ text.all }}</option>
          @for (o of statuses; track o[0]) { <option [value]="o[0]">{{ o[1] }}</option> }
        </bva-select-field>
      </div>
      <bva-panel-state [loading]="r.loading() && !r.data()" [error]="r.error()" [empty]="!r.loading() && !r.error() && items().length === 0" [emptyText]="text.empty" (retry)="r.reload()" />
      @if (!r.error() && items().length > 0) {
        <ul class="m-0 grid list-none gap-3 p-0">
          @for (item of items(); track item.id) {
            @let open = r.open() === item.id;
            <li class="grid gap-2 rounded-md border border-edge p-4 text-sm">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <span class="flex min-w-0 flex-col">
                  <span class="font-semibold">{{ item.name }}</span>
                  <span class="wrap-anywhere text-dim">{{ item.email }}{{ item.phone ? ' · ' + item.phone : '' }}</span>
                  <span class="text-xs text-dim">
                    {{ moment(item.createdAt) }} · {{ text.types[item.type] }} · {{ item.tenantId ? (item.tenantName ?? text.tenant('' + item.tenantId)) : text.bva }}
                  </span>
                </span>
                <span class="flex items-center gap-2">
                  <bva-badge [label]="text.statuses[item.status]" />
                  <button type="button" [attr.aria-expanded]="open" [attr.aria-label]="(open ? text.close : text.open) + ' ' + item.name" (click)="r.setOpen(open ? null : item.id)" [class]="line">
                    {{ open ? text.close : text.open }}
                  </button>
                </span>
              </div>
              @if (item.message) {
                <p class="wrap-break-word">{{ item.message }}</p>
              }
              @if (open) {
                <bva-live-request-detail [id]="item.id" (changed)="r.reload()" />
              }
            </li>
          }
        </ul>
      }
      <bva-pager [page]="r.page()" [pages]="r.pages()" (changed)="r.setPage($event)" />
    </bva-admin-card>
  `,
})
export class LiveRequests {
  readonly initial = input<string>()
  readonly tenantId = input<string>()
  protected readonly text = adminLive.requests
  protected readonly statuses = Object.entries(adminLive.requests.statuses)
  protected readonly line = BTN_LINE
  protected readonly moment = formatMoment
  protected readonly r = useAdminRequests(() => this.initial(), () => this.tenantId())
  protected readonly items = computed(() => this.r.data()?.items ?? [])
}
