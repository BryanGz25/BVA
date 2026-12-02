import AdminCard from '../admin/AdminCard'
import Button from '../ui/Button'
import type { AgentStoreState } from '../../hooks/useAgentStore'
import { agentStore as text } from '../../content/es'
import { money, packSavings } from '../../utils/agentStore'
export default function PanelAgentStoreCatalog({
  a,
  manage,
}: {
  a: AgentStoreState
  manage: boolean
}) {
  const data = a.data!
  return (
    <div className="grid gap-5">
      {data.trial.available && (
        <AdminCard title={text.trial} lead={text.trialLead(data.trial.days, data.trial.runs)}>
          <div className="grid gap-2">
            {data.products
              .filter(
                (p) =>
                  p.kind === 'agent' && p.isActive && !data.licensed.some((l) => l.code === p.code),
              )
              .map((p) => (
                <div key={p.code} className="flex justify-between gap-3">
                  <span>{p.name}</span>
                  {manage && (
                    <Button
                      disabled={a.busy}
                      onClick={() => void a.action('trial', { agentCode: p.code })}
                    >
                      {text.try}
                    </Button>
                  )}
                </div>
              ))}
          </div>
        </AdminCard>
      )}
      <h3 className="font-semibold">{text.catalog}</h3>
      <div className="grid gap-4 md:grid-cols-2">
        {data.products
          .filter((p) => p.isActive && p.kind !== 'extra_runs')
          .map((p) => (
            <article key={p.code} className="grid gap-2 rounded-md border border-edge p-4">
              <h4 className="font-semibold">{p.name}</h4>
              <p className="text-2xl font-semibold">
                {money(p.total)}
                {text.monthly}
              </p>
              <small className="text-dim">
                {money(p.price)}
                {text.base}
              </small>
              <p>
                {p.kind === 'agent'
                  ? text.runs(p.includedRuns) + text.monthly
                  : p.agents
                      .map((agent) => `${agent.name}: ${text.runs(agent.runs)}${text.monthly}`)
                      .join(' / ')}
              </p>
              {p.kind === 'pack' && packSavings(p, data.products) > 0 && (
                <p>{text.savings(money(packSavings(p, data.products)))}</p>
              )}
              {manage && data.purchase.enabled && !a.gatewayOff && (
                <Button disabled={a.busy} onClick={() => a.choose(p)}>
                  {text.buy}
                </Button>
              )}
            </article>
          ))}
      </div>
    </div>
  )
}
