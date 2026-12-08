import { ChangeDetectionStrategy, Component, computed } from '@angular/core'
import { AdminCard, AdminTable, Badge } from './admin-card'
import { LiveNewCampaign } from './live-new-campaign'
import { PanelState } from '../panel/panel-state'
import { BTN_LINE, Feedback, Pager, formatDay } from './live-ui'
import { useAdminCampaigns } from '../../hooks/useAdminCrm'
import { adminLive } from '../../content/es'

/** Promociones reales: lista, alta como borrador, publicar y pausar. */
@Component({
  selector: 'bva-live-campaigns',
  imports: [AdminCard, AdminTable, Badge, LiveNewCampaign, PanelState, Feedback, Pager],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="grid gap-6">
      <bva-admin-card [title]="text.title" [lead]="text.lead">
        <bva-panel-state [loading]="c.loading() && !c.data()" [error]="c.error()" [empty]="!c.loading() && !c.error() && items().length === 0" [emptyText]="text.empty" (retry)="c.reload()" />
        <bva-feedback [state]="c.state()" />
        @if (!c.error() && items().length > 0) {
          <bva-admin-table [paginate]="false" [head]="head" [rows]="items()">
            <ng-template let-p>
              <td><span class="font-semibold">{{ p.title }}</span></td>
              <td>{{ p.tenantId ? (p.tenantName ?? requests.tenant('' + p.tenantId)) : text.everyone }}</td>
              <td>{{ p.discountPercent ? p.discountPercent + ' %' : '—' }}</td>
              <td>{{ day(p.startsAt) }} – {{ day(p.endsAt) }}</td>
              <td><bva-badge [label]="statusNames[p.status]" /></td>
              <td>
                <button type="button" [disabled]="c.busy()" (click)="c.toggle(p)" [attr.aria-label]="(p.status === 'active' ? text.pause : text.publish) + ' ' + p.title" [class]="line">
                  {{ p.status === 'active' ? text.pause : text.publish }}
                </button>
              </td>
            </ng-template>
          </bva-admin-table>
        }
        <bva-pager [page]="c.page()" [pages]="c.pages()" (changed)="c.setPage($event)" />
      </bva-admin-card>
      <bva-admin-card [title]="text.addTitle">
        <bva-live-new-campaign [c]="c" />
      </bva-admin-card>
    </div>
  `,
})
export class LiveCampaigns {
  protected readonly text = adminLive.campaigns
  protected readonly statusNames: Record<string, string> = adminLive.campaigns.statuses
  protected readonly requests = adminLive.requests
  protected readonly head = [...adminLive.campaigns.head]
  protected readonly line = BTN_LINE
  protected readonly day = formatDay
  protected readonly c = useAdminCampaigns()
  protected readonly items = computed(() => this.c.data()?.items ?? [])
}
