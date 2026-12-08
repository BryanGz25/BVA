import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { PanelBilling } from '../panel/panel-billing'
import { PanelPlanProposal } from '../panel/panel-plan-proposal'
import { useBillingStatement } from '../../hooks/useBillingStatement'

/**
 * Facturación de la empresa (dueño o administrador): estado de pago, factura junta o separada,
 * pagos y la propuesta de mejora del plan.
 */
@Component({
  selector: 'bva-crm-plan',
  imports: [PanelBilling, PanelPlanProposal],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-6' },
  template: `
    <bva-panel-billing [api]="billing" [company]="company()" />
    <div class="print:hidden">
      <bva-panel-plan-proposal [modules]="modules()" [billingCycle]="yearly() ? 'yearly' : 'monthly'" [company]="company()" />
    </div>
  `,
})
export class CrmPlan {
  readonly company = input.required<string>()
  readonly modules = input.required<readonly string[]>()
  protected readonly billing = useBillingStatement()
  protected readonly yearly = computed(() => this.billing.data()?.lines.some((l) => l.concept === 'plan' && l.cycle === 'yearly') ?? false)
}
