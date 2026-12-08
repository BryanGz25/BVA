import { ChangeDetectionStrategy, Component, output } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { PanelState } from './panel-state'
import { BillingStanding } from './billing-standing'
import { Button } from '../ui/button'
import { billing as text } from '../../content/es'
import { useBillingStatement } from '../../hooks/useBillingStatement'
import type { PanelTab } from '../../utils/tenantPanel'

/** Inicio del dueño o administrador: cómo va con el pago, lo que paga al mes y atajos para contratar. */
@Component({
  selector: 'bva-panel-account-summary',
  imports: [AdminCard, PanelState, BillingStanding, Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <bva-admin-card [title]="text.summaryTitle">
      @if (b.data(); as data) {
        <div class="grid gap-4">
          <bva-billing-standing [statement]="data" />
          <div class="flex flex-wrap gap-3">
            <bva-button variant="secondary" (click)="tab.emit('plan')">{{ text.summaryLink }}</bva-button>
            <bva-button variant="secondary" [disabled]="!b.contract()" (click)="tab.emit('agentes')">{{ text.actions.agents }}</bva-button>
          </div>
        </div>
      } @else {
        <bva-panel-state [loading]="b.loading()" [error]="b.error()" (retry)="b.reload()" />
      }
    </bva-admin-card>
  `,
})
export class PanelAccountSummary {
  readonly tab = output<PanelTab>()
  protected readonly text = text
  protected readonly b = useBillingStatement()
}
