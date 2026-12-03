import PanelBilling from '../panel/PanelBilling'
import PanelPlanProposal from '../panel/PanelPlanProposal'
import { useBillingStatement } from '../../hooks/useBillingStatement'

/**
 * Facturación de la empresa (dueño o administrador): estado de pago, factura junta o separada,
 * pagos y la propuesta de mejora del plan.
 */
export default function CrmPlan({ company, modules }: { company: string; modules: readonly string[] }) {
  const billing = useBillingStatement()
  const yearly = billing.data?.lines.some((l) => l.concept === 'plan' && l.cycle === 'yearly')
  return (
    <div className="grid gap-6">
      <PanelBilling api={billing} company={company} />
      <div className="print:hidden">
        <PanelPlanProposal modules={modules} billingCycle={yearly ? 'yearly' : 'monthly'} company={company} />
      </div>
    </div>
  )
}
