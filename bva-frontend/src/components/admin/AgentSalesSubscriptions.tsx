import AdminCard, { Badge, Table } from './AdminCard'
import PanelState from '../panel/PanelState'
import { BTN_LINE, BTN_MAIN, SelectField } from './LiveUi'
import type { AgentSalesState } from '../../hooks/useAdminAgentSales'
import type { AgentSalesFilters } from '../../hooks/useAgentSalesFilters'
import type { AgentSales } from '../../services/adminAgentSalesService'
import { filterSales } from '../../utils/agentSales'
import { date, money } from '../../utils/agentStore'
import { adminAgentSales as text, agentStore } from '../../content/es'

const STATUSES = ['active', 'grace', 'paused', 'cancelled'] as const

type Props = { data: AgentSales; a: AgentSalesState; f: AgentSalesFilters }
type Row = AgentSales['subscriptions'][number]

/** Pausar pide confirmación; reactivar no quita nada y va directo. */
function Actions({ sub, a, f, simulated }: { sub: Row; a: AgentSalesState; f: AgentSalesFilters; simulated: boolean }) {
  if (sub.status === 'cancelled') return null
  const run = (path: string, body?: unknown) => {
    f.setPausing(null)
    void a.action(`subscriptions/${sub.id}/${path}`, body)
  }
  if (f.pausing === sub.id) {
    return (
      <div role="alertdialog" aria-label={text.pauseQuestion} className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold">{text.pauseQuestion}</span>
        <button type="button" disabled={a.busy} onClick={() => run('pause')} className={BTN_MAIN}>{text.pauseYes}</button>
        <button type="button" onClick={() => f.setPausing(null)} className={BTN_LINE}>{text.pauseNo}</button>
      </div>
    )
  }
  const paused = sub.status === 'paused'
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" disabled={a.busy} onClick={() => (paused ? run('resume') : f.setPausing(sub.id))} aria-label={`${paused ? text.resume : text.pause}: ${sub.tenantName}`} className={BTN_LINE}>
        {paused ? text.resume : text.pause}
      </button>
      {simulated && sub.provider === 'simulated' &&
        (['paid', 'failed'] as const).map((outcome) => (
          <button key={outcome} type="button" disabled={a.busy} onClick={() => run('simulate', { outcome })} className={BTN_LINE}>
            {outcome === 'paid' ? text.paid : text.failed}
          </button>
        ))}
    </div>
  )
}

export default function AgentSalesSubscriptions({ data, a, f }: Props) {
  const rows = filterSales(data.subscriptions, { company: f.company, status: f.subscriptionStatus })
  return (
    <AdminCard title={text.subscriptions}>
      <div className="mb-4 max-w-xs">
        <SelectField label={text.subscriptionStatus} value={f.subscriptionStatus} onChange={f.setSubscriptionStatus}>
          <option value="">{text.all}</option>
          {STATUSES.map((id) => <option key={id} value={id}>{agentStore.status[id]}</option>)}
        </SelectField>
      </div>
      <PanelState loading={false} error={false} empty={rows.length === 0} emptyText={agentStore.empty} onRetry={a.reload} />
      {rows.length > 0 && (
        <Table
          head={[...text.subscriptionHead]}
          rows={rows.map((sub) => [
            <span key="t" className="font-semibold">{sub.tenantName}</span>,
            sub.agents.map((x) => x.name).join(', '),
            money(sub.total),
            date(sub.status === 'grace' ? sub.graceUntil : sub.currentPeriodEnd),
            <Badge key="s">{agentStore.status[sub.status]}</Badge>,
            <Actions key="a" sub={sub} a={a} f={f} simulated={data.purchaseProvider === 'simulated'} />,
          ])}
        />
      )}
    </AdminCard>
  )
}
