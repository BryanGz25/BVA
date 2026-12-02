import { useCrmLoad } from '../../hooks/useCrmLoad'
import { crm } from '../../content/es'
import { money, valueLabel } from '../../utils/crm'

type Funnel = { stages: { status: string; count: number; value: string }[] }

/** Embudo: cuántos prospectos y cuánto valor hay en cada paso. */
export default function CrmFunnel() {
  const { data } = useCrmLoad<Funnel>('/crm/leads/funnel')
  if (!data) return null
  return (
    <section aria-label={crm.funnel.title}>
      <ul className="m-0 grid list-none grid-cols-2 gap-2 p-0 sm:grid-cols-5">
        {data.stages.map((stage) => (
          <li key={stage.status} className="rounded-md bg-subtle p-3">
            <p className="text-xs font-semibold tracking-wide text-dim uppercase">{valueLabel(stage.status)}</p>
            <p className="font-display text-xl font-semibold">{stage.count}</p>
            <p className="text-xs wrap-break-word text-dim">{money(stage.value)}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
