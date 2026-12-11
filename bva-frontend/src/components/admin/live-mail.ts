import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { AdminCard, AdminTable, Badge } from './admin-card'
import { PanelState } from '../panel/panel-state'
import { MailAudience } from './mail-audience'
import { MailComposer } from './mail-composer'
import { formatMoment } from './live-ui'
import { useAdminMail } from '../../hooks/useAdminMail'
import { adminLive } from '../../content/es'

const { mail: text } = adminLive

/** Correos de BVA a los socios y equipos de las empresas: redactar, filtrar, enviar y ver el historial. */
@Component({
  selector: 'bva-live-mail',
  imports: [AdminCard, AdminTable, Badge, PanelState, MailAudience, MailComposer],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-6' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      <div class="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <bva-mail-composer [mail]="mail" />
        <bva-mail-audience [mail]="mail" />
      </div>
    </bva-admin-card>
    <!-- Últimos correos enviados desde el panel, con cuántos salieron y cuántos fallaron. -->
    <bva-admin-card [title]="text.history">
      <bva-panel-state [loading]="mail.history.loading() && !mail.history.data()" [error]="mail.history.error()" [empty]="!mail.history.loading() && history().length === 0" [emptyText]="text.historyEmpty" (retry)="mail.history.reload()" />
      @if (history().length > 0) {
        <bva-admin-table [paginate]="false" [head]="text.historyHead" [rows]="history()">
          <ng-template let-b>
            <td>{{ moment(b.createdAt) }}</td>
            <td><span class="font-semibold">{{ b.subject }}</span></td>
            <td>{{ purpose(b.purpose) }}</td>
            <td>{{ b.recipients }}</td>
            <td>
              <span class="flex flex-wrap items-center gap-2">
                <bva-badge [label]="statusLabel[b.status]" />
                <span class="text-xs text-dim">{{ text.result(b.sent, b.failed) }}</span>
              </span>
            </td>
          </ng-template>
        </bva-admin-table>
      }
    </bva-admin-card>
  `,
})
export class LiveMail {
  /** Empresas elegidas en la lista («empresas:3-8»), si viene de ahí. */
  readonly initial = input<string>()
  protected readonly text = text
  protected readonly moment = formatMoment
  protected readonly statusLabel: Record<string, string> = text.statusLabel
  protected readonly mail = useAdminMail(() => this.initial())
  protected readonly history = computed(() => this.mail.history.data()?.items ?? [])
  protected purpose(key: keyof typeof text.purposes) {
    return text.purposes[key].split(' (')[0]
  }
}
