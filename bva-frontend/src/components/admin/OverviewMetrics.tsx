import type { ReactNode } from 'react'
import MetricsVisits from './MetricsVisits'
import { MetricsAi, MetricsSubscriptions } from './MetricsBusiness'
import PanelState from '../panel/PanelState'
import { useAdminMetrics } from '../../hooks/useAdminInsights'
import { adminLive } from '../../content/es'

const { metrics: text } = adminLive

/** Un bloque de cifras con su título: agrupa lo que se lee junto. */
export function OverviewGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="grid gap-3">
      <h2 className="text-xs font-semibold tracking-wide text-dim uppercase">{title}</h2>
      {children}
    </section>
  )
}

/** Visitas, suscripciones e IA. Carga aparte: si falla, el resto del resumen sigue visible. */
export default function OverviewMetrics() {
  const { data, loading, error, reload } = useAdminMetrics()
  // Un servidor viejo o una respuesta incompleta no rompe el resumen: se ofrece reintentar.
  const complete = Boolean(data?.visits?.byDay && data.subscriptions?.byStatus && data.ai?.byResult && data.people)
  if (!data || !complete) return <PanelState loading={loading} error={error || (!loading && !complete)} empty={false} emptyText="" onRetry={reload} />
  return (
    <>
      <OverviewGroup title={text.groups.visits}>
        <MetricsVisits visits={data.visits} />
      </OverviewGroup>
      <OverviewGroup title={text.groups.business}>
        <MetricsSubscriptions subscriptions={data.subscriptions} />
      </OverviewGroup>
      <OverviewGroup title={text.groups.ai}>
        <MetricsAi ai={data.ai} people={data.people} />
      </OverviewGroup>
    </>
  )
}
