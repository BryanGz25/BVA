import AdminCard from '../admin/AdminCard'
import Button from '../ui/Button'
import PanelAgentExtraRuns from './PanelAgentExtraRuns'
import type { AgentStoreState } from '../../hooks/useAgentStore'
import { agentStore as text } from '../../content/es'
import { date, money, subscriptionLabel, usagePercent } from '../../utils/agentStore'
export default function PanelAgentStoreAccount({
  a,
  manage,
}: {
  a: AgentStoreState
  manage: boolean
}) {
  const data = a.data!
  return (
    <>
      <AdminCard title={text.mine}>
        {!data.subscriptions.length && <p>{text.empty}</p>}
        {data.trial.used && (
          <p>
            {data.trial.used.agentName} · {text.trial} · {text.ends(date(data.trial.used.endsAt))}
          </p>
        )}
        {data.licensed
          .filter(
            (l) =>
              !data.subscriptions.some((s) => s.agents.some((agent) => agent.code === l.code)) &&
              data.trial.used?.agentCode !== l.code,
          )
          .map((l) => (
            <p key={l.code}>{l.name}</p>
          ))}
        {data.subscriptions.map((s) => (
          <article key={s.id} className="grid gap-2 border-b border-edge py-3">
            <h3>
              {s.agents.map((x) => x.name).join(', ')} · {subscriptionLabel(s)}
            </h3>
            <p>
              {money(s.total)} ·{' '}
              {s.cancelAtPeriodEnd || s.status === 'cancelled'
                ? text.ends(date(s.currentPeriodEnd))
                : text.next(date(s.currentPeriodEnd))}
            </p>
            {manage && s.status !== 'cancelled' && (
              <div className="flex flex-wrap gap-2">
                {s.cancelAtPeriodEnd ? (
                  <Button
                    disabled={a.busy}
                    onClick={() => void a.action(`subscriptions/${s.id}/resume`)}
                  >
                    {text.resume}
                  </Button>
                ) : a.confirm === String(s.id) ? (
                  <>
                    <Button
                      disabled={a.busy}
                      onClick={() => void a.action(`subscriptions/${s.id}/cancel`)}
                    >
                      {text.confirm}
                    </Button>
                    <Button onClick={() => a.setConfirm(null)}>{text.back}</Button>
                  </>
                ) : (
                  <Button disabled={a.busy} onClick={() => a.setConfirm(String(s.id))}>
                    {text.cancel}
                  </Button>
                )}
              </div>
            )}
          </article>
        ))}
      </AdminCard>
      <AdminCard title={text.usage}>
        {!data.quotas.length && <p>{text.empty}</p>}
        {data.quotas.map((q, i) => (
          <article key={`${q.agentCode}-${i}`} className="grid gap-3 border-b border-edge py-4">
            <h3>{q.agentName}</h3>
            <p>{text.used(q.usedRuns, q.includedRuns, q.extraRuns)}</p>
            <progress
              aria-label={q.agentName}
              className="h-3 w-full accent-blue"
              max={100}
              value={usagePercent(q.usedRuns, q.includedRuns, q.extraRuns)}
            />
            <p className="text-dim">
              {date(q.periodStart)} · {date(q.periodEnd)}
            </p>
            {manage && q.source !== 'trial' && <PanelAgentExtraRuns a={a} code={q.agentCode} />}
          </article>
        ))}
      </AdminCard>
      <AdminCard title={text.history}>
        {!data.orders.length && !data.payments.length && <p>{text.empty}</p>}
        {data.orders.map((o) => (
          <div key={o.id} className="flex flex-wrap items-center gap-3 border-b border-edge py-3">
            <span>
              {text.order} {o.id} ·{' '}
              {data.products.find((p) => p.code === o.productCode)?.name ||
                o.agents.map((agent) => agent.name).join(', ') ||
                text.agent}{' '}
              · {date(o.createdAt)} · {text.status[o.status]} · {money(o.total)}
            </span>
            {manage && o.status === 'pending' && o.checkoutUrl && (
              <Button to={o.checkoutUrl}>{text.continue}</Button>
            )}
          </div>
        ))}
        {data.payments.map((p) => (
          <p key={p.id} className="py-2">
            {text.payment} {p.id} · {text.order} {p.orderId} · {date(p.paidAt)} ·{' '}
            {text.status[p.status]} · {money(p.total)}
          </p>
        ))}
      </AdminCard>
    </>
  )
}
