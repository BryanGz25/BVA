import AdminCard, { StatTiles } from './AdminCard'
import PanelState from '../panel/PanelState'
import Button from '../ui/Button'
import LiveAgentSalesProducts from './LiveAgentSalesProducts'
import LiveAgentSalesCourtesy from './LiveAgentSalesCourtesy'
import { useAdminAgentSales } from '../../hooks/useAdminAgentSales'
import { adminAgentSales as text, agentStore } from '../../content/es'
import { money, subscriptionLabel, date } from '../../utils/agentStore'
export default function LiveAgentSales() {
  const a = useAdminAgentSales()
  const d = a.data
  if (!d || a.loading || a.error)
    return (
      <AdminCard title={text.title}>
        <PanelState
          loading={a.loading}
          error={a.error}
          empty={false}
          emptyText=""
          onRetry={a.reload}
        />
      </AdminCard>
    )
  const s = d.summary
  const values = [
    String(s.activeSubscriptions),
    String(s.inGrace),
    String(s.paused),
    money(s.monthlyRecurring),
    money(s.revenueThisMonth),
    money(s.aiCostThisMonth),
    money(Number(s.revenueThisMonth) - Number(s.aiCostThisMonth)),
  ]
  return (
    <div className="grid gap-6">
      <h2 className="font-display text-xl font-semibold">{text.title}</h2>
      <p role="status">{a.message}</p>
      <StatTiles items={text.stats.map((label, i) => ({ label, value: values[i] }))} />
      <LiveAgentSalesProducts a={a} />
      <AdminCard title={text.subscriptions}>
        {!d.subscriptions.length && <p>{agentStore.empty}</p>}
        {d.subscriptions.map((sub) => (
          <article key={sub.id} className="grid gap-2 border-b border-edge py-3">
            <h3>
              {sub.tenantName} · {sub.agents.map((x) => x.name).join(', ')} ·{' '}
              {subscriptionLabel(sub)}
            </h3>
            <p>
              {money(sub.total)} · {date(sub.currentPeriodEnd)}
            </p>
            <div className="flex flex-wrap gap-2">
              {sub.status !== 'cancelled' && (
                <Button
                  disabled={a.busy}
                  onClick={() =>
                    void a.action(
                      `subscriptions/${sub.id}/${sub.status === 'paused' ? 'resume' : 'pause'}`,
                    )
                  }
                >
                  {sub.status === 'paused' ? text.resume : text.pause}
                </Button>
              )}
              {d.purchaseProvider === 'simulated' &&
                sub.provider === 'simulated' &&
                sub.status !== 'cancelled' &&
                (['paid', 'failed'] as const).map((outcome) => (
                  <Button
                    key={outcome}
                    disabled={a.busy}
                    onClick={() => void a.action(`subscriptions/${sub.id}/simulate`, { outcome })}
                  >
                    {outcome === 'paid' ? text.paid : text.failed}
                  </Button>
                ))}
            </div>
          </article>
        ))}
      </AdminCard>
      <AdminCard title={text.orders}>
        {!d.orders.length && <p>{agentStore.empty}</p>}
        {d.orders.map((o) => (
          <article
            key={o.id}
            className={`rounded border p-3 ${o.status === 'review' ? 'border-amber-500 bg-amber-500/10' : 'border-edge'}`}
          >
            <p>
              {o.tenantName} · {o.productCode} · {agentStore.status[o.status]} · {money(o.total)} ·{' '}
              {date(o.createdAt)}
            </p>
            {o.reviewReason && <p>{o.reviewReason}</p>}
          </article>
        ))}
      </AdminCard>
      <AdminCard title={text.usage}>
        {!d.quotas.length && <p>{agentStore.empty}</p>}
        {d.quotas.map((q, i) => (
          <p key={i} className="border-b border-edge py-3">
            {q.tenantName} · {q.agentName} ·{' '}
            {agentStore.used(q.usedRuns, q.includedRuns, q.extraRuns)} · {date(q.periodEnd)}
          </p>
        ))}
      </AdminCard>
      <LiveAgentSalesCourtesy a={a} />
    </div>
  )
}
