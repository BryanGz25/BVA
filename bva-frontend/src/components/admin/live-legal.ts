import { ChangeDetectionStrategy, Component } from '@angular/core'
import { AdminCard, AdminTable } from './admin-card'
import { FilterChips } from '../ui/filter-chips'
import { LegalForm } from './legal-form'
import { PanelState } from '../panel/panel-state'
import { formatDay } from './live-ui'
import { useAdminLegal } from '../../hooks/useAdminLegal'
import { LEGAL_KEYS, type LegalKey } from '../../services/adminLegalService'
import { adminLive } from '../../content/es'

/** Textos legales: versión vigente, publicación de una nueva e historial. */
@Component({
  selector: 'bva-live-legal',
  imports: [AdminCard, AdminTable, FilterChips, LegalForm, PanelState],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <div class="grid gap-6">
      <bva-admin-card [title]="text.title" [lead]="text.lead">
        <p role="note" class="mb-4 rounded-md border border-amber-500 bg-amber-500/10 p-3 text-sm">{{ text.siteWarning }}</p>
        <bva-filter-chips [options]="options" [value]="l.key()" [label]="text.title" (changed)="l.choose($any($event))" />
        <div class="mt-4">
          @if (l.loaded(); as loaded) {
            <p class="mb-4 text-sm text-dim">{{ loaded.row ? text.current(loaded.row.version, day(loaded.row.publishedAt)) : text.never }}</p>
            @for (k of [l.key()]; track k) {
              <bva-legal-form [l]="l" />
            }
          } @else {
            <bva-panel-state [loading]="!l.current.error()" [error]="l.current.error()" [empty]="false" emptyText="" (retry)="l.current.reload()" />
          }
        </div>
      </bva-admin-card>
      <bva-admin-card [title]="text.history">
        <bva-panel-state [loading]="l.history.loading() && !l.history.data()" [error]="l.history.error()" [empty]="!l.history.loading() && !l.history.error() && l.versions().length === 0" [emptyText]="text.never" (retry)="l.history.reload()" />
        @if (l.versions().length > 0) {
          <bva-admin-table [head]="head" [rows]="l.versions()">
            <ng-template let-v>
              <td>{{ v.version }}</td>
              <td>{{ v.title }}</td>
              <td>{{ day(v.publishedAt) }}</td>
            </ng-template>
          </bva-admin-table>
        }
      </bva-admin-card>
    </div>
  `,
})
export class LiveLegal {
  protected readonly text = adminLive.legal
  protected readonly head = [...adminLive.legal.historyHead]
  protected readonly options = LEGAL_KEYS.map((id: LegalKey) => ({ id, label: adminLive.legal.documents[id] }))
  protected readonly day = formatDay
  protected readonly l = useAdminLegal()
}
