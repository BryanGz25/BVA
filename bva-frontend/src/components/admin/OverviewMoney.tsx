import { StatTiles } from './AdminCard'
import PanelState from '../panel/PanelState'
import { useAdminRevenue } from '../../hooks/useAdminBilling'
import { formatAmount } from '../../utils/billingForm'
import { adminLive } from '../../content/es'

const { overview: text } = adminLive

/** Ingreso recurrente y cobrado del mes, por moneda. El detalle vive en «Ingresos». */
export default function OverviewMoney() {
  const { data, loading, error, reload } = useAdminRevenue()
  if (!data) {
    return <PanelState loading={loading} error={error} empty={false} emptyText="" onRetry={reload} />
  }
  return (
    <section aria-label={text.money}>
      <StatTiles
        items={data.currencies.flatMap((c) => [
          { label: text.mrr(c.currency), value: formatAmount(c.monthlyRecurring, c.currency) },
          { label: text.collected(c.currency), value: formatAmount(c.collectedThisMonth, c.currency) },
        ])}
      />
    </section>
  )
}
