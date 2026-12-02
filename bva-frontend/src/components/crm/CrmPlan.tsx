import AdminCard from '../admin/AdminCard'
import PanelState from '../panel/PanelState'
import PanelPlanProposal from '../panel/PanelPlanProposal'
import Button from '../ui/Button'
import { useCrmLoad } from '../../hooks/useCrmLoad'
import { whatsappUrl } from '../../config/site'
import { crm } from '../../content/es'
import { day, money, valueLabel } from '../../utils/crm'

type Subscription = {
  id: string | number
  plan: string
  status: string
  billingCycle: string
  price: string
  currentPeriodStart: string
  currentPeriodEnd: string
}

type Payment = { id: string | number; amount: string; status: string; paidOn: string; method: string }

const { plan: text } = crm
const period = (s: Subscription) => `${day(s.currentPeriodStart)} – ${day(s.currentPeriodEnd)}`

/**
 * Plan y facturación de la empresa (solo lectura, solo el dueño), con el desglose de la mensualidad
 * y la propuesta de mejora.
 */
export default function CrmPlan({ company, modules }: { company: string; modules: readonly string[] }) {
  const { data, loading, error, reload } = useCrmLoad<{ current: Subscription | null; history: Subscription[]; payments?: Payment[] }>('/subscriptions')
  const current = data?.current
  const previous = data?.history.filter((s) => s.id !== current?.id) ?? []
  const payments = data?.payments ?? []
  return (
    <div className="grid gap-6">
      <AdminCard title={text.title} lead={text.lead}>
        <div className="grid gap-4">
          <PanelState loading={loading} error={error} empty={!loading && !error && !current} emptyText={text.empty} onRetry={reload} />
          {!loading && !error && current && (
            <dl className="m-0 grid gap-3 rounded-md bg-subtle p-4 sm:grid-cols-2">
              {[
                [text.plan, `${valueLabel(current.plan)} · ${valueLabel(current.status)}`],
                [text.price, money(current.price)],
                [text.cycle, valueLabel(current.billingCycle)],
                [text.period, period(current)],
              ].map(([term, value]) => (
                <div key={term}>
                  <dt className="text-xs font-semibold tracking-wide text-dim uppercase">{term}</dt>
                  <dd className="m-0 font-display text-lg font-semibold wrap-break-word">{value}</dd>
                </div>
              ))}
            </dl>
          )}
          {previous.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold">{text.history}</h3>
              <ul className="m-0 mt-2 grid list-none gap-1 p-0 text-sm text-dim">
                {previous.map((s) => (
                  <li key={s.id}>{period(s)} · {valueLabel(s.plan)} · {money(s.price)}</li>
                ))}
              </ul>
            </div>
          )}
          {!loading && !error && current && (
            <div>
              <h3 className="text-sm font-semibold">{text.payments}</h3>
              {payments.length === 0 ? (
                <p className="mt-2 text-sm text-dim">{text.noPayments}</p>
              ) : (
                <ul className="m-0 mt-2 grid list-none gap-1 p-0 text-sm text-dim">
                  {payments.map((p) => (
                    <li key={p.id}>{day(p.paidOn)} · {money(p.amount)} · {valueLabel(p.method)} · {text.paymentStatuses[p.status]}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
          <Button variant="secondary" href={whatsappUrl(text.changeMessage(company))} className="justify-self-start">{text.change} ↗</Button>
        </div>
      </AdminCard>
      <PanelPlanProposal modules={modules} billingCycle={current?.billingCycle} company={company} />
    </div>
  )
}
