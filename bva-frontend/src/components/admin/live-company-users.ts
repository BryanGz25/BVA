import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { AdminCard, AdminTable } from './admin-card'
import { PanelState } from '../panel/panel-state'
import { BTN_LINE, Feedback, formatMoment } from './live-ui'
import { useSupportUsers } from '../../hooks/useAdminSupport'
import type { Id } from '../../services/adminTenantService'
import { adminSupport } from '../../content/es'

@Component({
  selector: 'bva-live-company-users',
  imports: [AdminCard, AdminTable, PanelState, Feedback],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-admin-card [title]="text.usersTitle" [lead]="text.usersLead">
      <bva-panel-state [loading]="users.loading()" [error]="users.error()" [empty]="!users.loading() && !users.error() && !users.data()?.users?.length" [emptyText]="text.noUsers" (retry)="users.reload()" />
      @if (!users.loading() && !users.error() && users.data()?.users?.length) {
        <bva-admin-table [head]="head" [rows]="users.data()!.users">
          <ng-template let-user>
            <td>{{ user.fullName }}</td>
            <td class="wrap-anywhere">{{ user.email }}</td>
            <td>{{ roles[user.role] }}</td>
            <td>{{ statuses[user.status] }}</td>
            <td>{{ user.lastLoginAt ? moment(user.lastLoginAt) : text.never }}</td>
            <td>
              <div class="flex flex-wrap gap-2">
                <button type="button" [class]="line" [disabled]="users.busy() || user.status !== 'active'" (click)="users.setPending({ user, action: 'link' })">{{ text.sendLink }}</button>
                <button type="button" [class]="line" [disabled]="users.busy()" (click)="users.setPending({ user, action: user.status === 'active' ? 'disabled' : 'active' })">{{ user.status === 'active' ? text.disable : text.activate }}</button>
              </div>
            </td>
          </ng-template>
        </bva-admin-table>
      }
      @if (users.pending(); as p) {
        <div class="my-3 rounded-md border border-edge bg-subtle p-3" role="group" [attr.aria-label]="text.confirmTitle">
          <p class="text-sm wrap-anywhere text-fg">{{ text.confirm(p.user.email, p.action) }}</p>
          <div class="mt-2 flex gap-2">
            <button type="button" [class]="line" [disabled]="users.busy()" (click)="users.confirm()">{{ text.confirmTitle }}</button>
            <button type="button" [class]="line" [disabled]="users.busy()" (click)="users.setPending(null)">{{ text.cancel }}</button>
          </div>
        </div>
      }
      <bva-feedback [state]="users.state()" />
    </bva-admin-card>
  `,
})
export class LiveCompanyUsers {
  readonly tenantId = input.required<Id>()
  protected readonly text = adminSupport
  protected readonly roles: Record<string, string> = adminSupport.roles
  protected readonly statuses: Record<string, string> = adminSupport.statuses
  protected readonly head = [...adminSupport.userHead]
  protected readonly line = BTN_LINE
  protected readonly moment = formatMoment
  protected readonly users = useSupportUsers(() => this.tenantId())
}
