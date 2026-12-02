import AdminCard from '../admin/AdminCard'
import Button from '../ui/Button'
import type { AgentStoreState } from '../../hooks/useAgentStore'
import { agentStore as text } from '../../content/es'
import { alreadyOwned, money, packSavings } from '../../utils/agentStore'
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
      {data.trial.available && a.trialProducts.length > 0 && (
        <AdminCard title={text.trial} lead={text.trialLead(data.trial.days, data.trial.runs)}>
          <div className="flex flex-wrap items-end gap-3">
            <label className="grid min-w-0 flex-1 gap-1">
              {text.agent}
              <select
                value={a.trialAgent}
                onChange={(e) => a.setTrialCode(e.target.value)}
                disabled={!manage || a.busy}
                className="min-h-12 w-full rounded border border-edge bg-surface p-2 text-fg"
              >
                {a.trialProducts.map((p) => (
                  <option key={p.code} value={p.code}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
            {manage && (
              <Button
                disabled={a.busy}
                onClick={() => void a.action('trial', { agentCode: a.trialAgent })}
              >
                {text.try}
              </Button>
            )}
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
              {p.kind === 'agent' ? (
                <p>
                  {text.runs(p.includedRuns)}
                  {text.monthly}
                </p>
              ) : (
                <ul className="grid list-disc gap-1 pl-5">
                  {p.agents.map((agent) => (
                    <li key={agent.code}>
                      {agent.name}: {text.runs(agent.runs)}
                      {text.monthly}
                    </li>
                  ))}
                </ul>
              )}
              {p.kind === 'pack' && packSavings(p, data.products) > 0 && (
                <p>{text.savings(money(packSavings(p, data.products)))}</p>
              )}
              {alreadyOwned(p, data.subscriptions) ? (
                <p className="font-semibold text-dim">{text.owned}</p>
              ) : (
                manage &&
                data.purchase.enabled &&
                !a.gatewayOff && (
                  <Button disabled={a.busy} onClick={() => a.choose(p)}>
                    {text.buy}
                  </Button>
                )
              )}
            </article>
          ))}
      </div>
    </div>
  )
}
