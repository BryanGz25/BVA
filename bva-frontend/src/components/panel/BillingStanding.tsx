import { StatTiles } from '../admin/AdminCard'
import { billing as text } from '../../content/es'
import type { Statement } from '../../services/billingService'
import { activeAgents, standingTone, type StandingTone } from '../../utils/billingStatement'
import { day, money } from '../../utils/crm'

const TONE: Record<StandingTone, string> = {
  ok: 'border-success/40 bg-success/10',
  warn: 'border-warning/50 bg-warning/10',
  error: 'border-error/50 bg-error/10',
  neutral: 'border-edge bg-subtle',
}
const DOT: Record<StandingTone, string> = { ok: 'bg-success', warn: 'bg-warning', error: 'bg-error', neutral: 'bg-dim' }

/** Cómo va la cuenta con el pago y las cifras clave: lo que paga al mes, el próximo cobro y los agentes. */
export default function BillingStanding({ statement }: { statement: Statement }) {
  const tone = standingTone(statement.standing)
  const standing = text.standing[statement.standing]
  return (
    <div className="grid gap-4">
      <div role={tone === 'ok' || tone === 'neutral' ? 'status' : 'alert'} className={`flex items-start gap-3 rounded-md border p-4 ${TONE[tone]}`}>
        <span aria-hidden="true" className={`mt-1.5 size-2.5 shrink-0 rounded-full ${DOT[tone]}`} />
        <p className="text-sm">
          <strong className="font-semibold">{standing.label}.</strong> {standing.text}
        </p>
      </div>
      <StatTiles
        items={[
          { label: text.kpi.monthly, value: money(statement.totals.monthly) },
          { label: text.kpi.next, value: statement.nextCharge ? day(statement.nextCharge) : '—' },
          { label: text.kpi.plan, value: money(statement.totals.plan) },
          { label: `${text.kpi.agents} · ${text.kpi.agentsCount(activeAgents(statement))}`, value: money(statement.totals.agents) },
        ]}
      />
    </div>
  )
}
