import { Link } from 'react-router-dom'
import AdminCard, { Badge } from '../admin/AdminCard'
import { client, pricing } from '../../content/es'
import { PATHS } from '../../routing/paths'
import type { ClientOverview } from '../../services/clientService'
import { planProposal, toBilling } from '../../utils/clientPlan'
import { moduleName } from '../../utils/clientKpis'
import { formatDay } from '../../utils/clientFormat'
import { formatColones } from '../../utils/pricing'

const { plan: text } = client
const Line = ({ label, value, strong }: { label: string; value: string; strong?: boolean }) => (
  <div
    className={`flex items-baseline justify-between gap-4 py-2 ${strong ? 'border-t border-edge pt-3 font-display text-lg font-semibold' : 'text-sm'}`}
  >
    <span className={strong ? '' : 'text-dim'}>{label}</span>
    <span className="font-semibold whitespace-nowrap">{value}</span>
  </div>
)

/**
 * Mi plan: desglose de lo que paga (base + módulos − paquete, con tope) y la propuesta de BVA:
 * pasar a pago anual y los módulos que podría sumar, con su costo real.
 */
export default function ClientPlan({ overview }: { overview: ClientOverview }) {
  const { subscription, modules } = overview
  const p = planProposal(modules, toBilling(subscription?.billingCycle))
  const { quote } = p

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <AdminCard title={text.title} lead={text.lead}>
        {subscription && (
          <div className="mb-4 flex flex-wrap items-center gap-2 text-sm">
            <Badge>{text.status[subscription.status] ?? subscription.status}</Badge>
            <span className="text-dim">
              {text.billing[p.billing]} · {text.nextCharge}:{' '}
              {formatDay(subscription.currentPeriodEnd)}
            </span>
          </div>
        )}
        <Line label={text.base} value={formatColones(quote.base)} />
        <p className="mt-2 text-xs font-semibold tracking-wide text-dim uppercase">
          {text.modulesTitle}
        </p>
        {p.lines.map((l) => (
          <Line key={l.id} label={moduleName(l.id)} value={formatColones(l.price)} />
        ))}
        {quote.discount > 0 && (
          <Line
            label={text.bundle(Math.round(quote.discountRate * 100))}
            value={`− ${formatColones(quote.discount)}`}
          />
        )}
        {quote.capSavings > 0 && (
          <Line label={text.cap} value={`− ${formatColones(quote.capSavings)}`} />
        )}
        <Line
          label={text.monthly}
          value={`${formatColones(quote.perMonth)} ${pricing.perMonth}`}
          strong
        />
      </AdminCard>

      <AdminCard title={text.proposalTitle}>
        <div className="grid gap-4">
          <div className="rounded-md border border-accent/40 bg-accent/8 p-4">
            <p className="font-semibold">{text.annualTitle}</p>
            <p className="mt-1 text-sm text-dim">
              {p.annualSavings > 0
                ? text.annualBody(formatColones(p.annual.perYear), formatColones(p.annualSavings))
                : text.annualDone}
            </p>
          </div>
          <div>
            <p className="font-semibold">{text.addTitle}</p>
            {p.suggestions.length === 0 ? (
              <p className="mt-1 text-sm text-dim">{text.allIn}</p>
            ) : (
              <>
                <p className="mt-1 text-sm text-dim">{text.addBody}</p>
                <ul className="mt-3 grid gap-2">
                  {p.suggestions.map((s) => (
                    <li
                      key={s.id}
                      className="flex items-center justify-between gap-3 rounded-md bg-subtle px-3 py-2 text-sm"
                    >
                      {moduleName(s.id)}
                      <span className="font-semibold whitespace-nowrap">
                        + {formatColones(s.extraPerMonth)} {text.perMonth}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
          <Link
            to={PATHS.contact}
            className="inline-flex min-h-10 w-fit items-center rounded-md bg-accent px-4 text-sm font-semibold text-accent-contrast no-underline transition-colors hover:bg-accent-strong"
          >
            {text.contact}
          </Link>
        </div>
      </AdminCard>
    </div>
  )
}
