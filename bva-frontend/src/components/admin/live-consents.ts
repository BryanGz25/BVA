import { ChangeDetectionStrategy, Component } from '@angular/core'
import { AdminCard, AdminTable } from './admin-card'
import { PanelState } from '../panel/panel-state'
import { useAdminConsents } from '../../hooks/useAdminConsents'
import { adminLive } from '../../content/es'

@Component({
  selector: 'bva-live-consents',
  imports: [AdminCard, AdminTable, PanelState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      <bva-panel-state [loading]="a.loading()" [error]="a.error()" [empty]="!a.totals().length" [emptyText]="text.empty" (retry)="a.reload()" />
      @if (!a.loading() && !a.error() && a.totals().length > 0) {
        <bva-admin-table [paginate]="false" [head]="head" [rows]="a.totals()">
          <ng-template let-row>
            <td>{{ row.document }}</td>
            <td>{{ row.accepted }}</td>
            <td>{{ row.rejected }}</td>
            <td>{{ row.accepted + row.rejected }}</td>
          </ng-template>
        </bva-admin-table>
      }
    </bva-admin-card>
  `,
})
export class LiveConsents {
  protected readonly text = adminLive.consents
  protected readonly head = [...adminLive.consents.head]
  protected readonly a = useAdminConsents()
}
