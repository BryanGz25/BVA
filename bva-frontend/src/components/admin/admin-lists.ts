import { ChangeDetectionStrategy, Component } from '@angular/core'
import { DEMO_AUDIT, DEMO_CAMPAIGNS, DEMO_REQUESTS } from '../../config/adminDemo'
import { admin } from '../../content/es'
import { AdminCard, AdminTable, Badge } from './admin-card'

@Component({
  selector: 'bva-admin-audit',
  imports: [AdminCard, AdminTable],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      <bva-admin-table [head]="head" [rows]="rows">
        <ng-template let-a>
          <td>{{ a.when }}</td><td>{{ a.who }}</td><td>{{ a.action }}</td><td>{{ a.target }}</td><td>{{ a.ip }}</td>
        </ng-template>
      </bva-admin-table>
    </bva-admin-card>
  `,
})
export class AdminAudit {
  protected readonly text = admin.audit
  protected readonly head = ['Cuándo', 'Quién', 'Acción', 'Objetivo', 'IP']
  protected readonly rows = DEMO_AUDIT
}

@Component({
  selector: 'bva-admin-campaigns',
  imports: [AdminCard, AdminTable, Badge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      <bva-admin-table [head]="head" [rows]="rows">
        <ng-template let-c>
          <td>{{ c.name }}</td><td>{{ c.tenant }}</td><td>{{ c.discount }}</td><td>{{ c.period }}</td><td><bva-badge [label]="c.status" /></td>
        </ng-template>
      </bva-admin-table>
    </bva-admin-card>
  `,
})
export class AdminCampaigns {
  protected readonly text = admin.campaigns
  protected readonly head = ['Campaña', 'Empresa', 'Beneficio', 'Periodo', 'Estado']
  protected readonly rows = DEMO_CAMPAIGNS
}

@Component({
  selector: 'bva-admin-requests',
  imports: [AdminCard, AdminTable, Badge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      <bva-admin-table [head]="head" [rows]="rows">
        <ng-template let-r>
          <td>{{ r.name }}</td><td>{{ r.from }}</td><td>{{ r.topic }}</td><td><bva-badge [label]="r.stage" /></td>
        </ng-template>
      </bva-admin-table>
    </bva-admin-card>
  `,
})
export class AdminRequests {
  protected readonly text = admin.requests
  protected readonly head = ['Cliente', 'Origen', 'Interés', 'Etapa']
  protected readonly rows = DEMO_REQUESTS
}
