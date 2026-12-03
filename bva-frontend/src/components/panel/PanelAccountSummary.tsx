import AdminCard from '../admin/AdminCard'
import PanelState from './PanelState'
import BillingStanding from './BillingStanding'
import Button from '../ui/Button'
import { billing as text } from '../../content/es'
import { useBillingStatement } from '../../hooks/useBillingStatement'
import type { PanelTab } from '../../utils/tenantPanel'

/** Inicio del dueño o administrador: cómo va con el pago, lo que paga al mes y atajos para contratar. */
export default function PanelAccountSummary({ onTab }: { onTab: (tab: PanelTab) => void }) {
  const { data, loading, error, reload, contract } = useBillingStatement()
  return (
    <AdminCard title={text.summaryTitle}>
      {!data ? (
        <PanelState loading={loading} error={error} empty={false} emptyText="" onRetry={reload} />
      ) : (
        <div className="grid gap-4">
          <BillingStanding statement={data} />
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={() => onTab('plan')}>{text.summaryLink}</Button>
            <Button variant="secondary" onClick={() => onTab('agentes')} disabled={!contract}>{text.actions.agents}</Button>
          </div>
        </div>
      )}
    </AdminCard>
  )
}
