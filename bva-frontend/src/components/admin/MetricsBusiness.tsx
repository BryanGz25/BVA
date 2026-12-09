import { StatTiles } from './AdminCard'
import RankList from './RankList'
import { count, share } from '../../utils/adminMetrics'
import type { AdminMetrics } from '../../services/adminInsightsService'
import { adminLive } from '../../content/es'

const { metrics: text, billing, industries } = adminLive

type Props = Pick<AdminMetrics, 'subscriptions' | 'ai' | 'people'>
const PANEL = 'grid gap-6 rounded-xl border border-edge bg-surface p-5 shadow-sm transition-colors duration-300 md:grid-cols-2'

/** Suscripciones, uso de IA y personas: lo que dice cómo va el negocio de BVA. */
export function MetricsSubscriptions({ subscriptions: s }: Pick<Props, 'subscriptions'>) {
  const tiles = [
    { label: text.business.active, value: count(s.byStatus.active ?? 0) },
    { label: text.business.trialing, value: count(s.byStatus.trialing ?? 0), hint: `${text.business.trialsEnding}: ${count(s.trialsEnding7)}` },
    { label: text.business.pastDue, value: count(s.byStatus.past_due ?? 0) },
    { label: text.business.conversion, value: `${s.trialConversion} %`, hint: `${text.business.newTenants}: ${count(s.newTenants30)}` },
  ]
  const plans = (Object.keys(billing.plans) as (keyof typeof billing.plans)[]).map((p) => ({ label: billing.plans[p], value: s.byPlan[p] ?? 0 }))
  const sectors = (Object.keys(industries) as (keyof typeof industries)[]).map((i) => ({ label: industries[i], value: s.byIndustry[i] ?? 0 }))
  return (
    <div className="grid gap-4">
      <StatTiles items={tiles} />
      <div className={PANEL}>
        <RankList title={text.business.byPlan} empty="" items={plans} />
        <RankList title={text.business.byIndustry} empty="" items={sectors.sort((a, b) => b.value - a.value)} />
      </div>
    </div>
  )
}

export function MetricsAi({ ai, people }: Pick<Props, 'ai' | 'people'>) {
  const ok = ai.byResult.ok ?? 0
  const tiles = [
    { label: text.ai.using, value: count(ai.tenantsUsing30), hint: `${text.ai.licensed}: ${count(Math.max(ai.tenantsWithLicense, ai.tenantsWithSubscription))}` },
    { label: text.ai.runs, value: count(ai.runs30) },
    { label: text.ai.okRate, value: `${share(ok, ai.runs30)} %`, hint: `${text.ai.review}: ${count(ai.byResult.revisar ?? 0)} · ${text.ai.errors}: ${count(ai.byResult.error ?? 0)}` },
    { label: text.people.active, value: count(people.active), hint: `${text.people.recent}: ${count(people.activeLast7)}` },
  ]
  return (
    <div className="grid gap-4">
      <StatTiles items={tiles} />
      <div className="rounded-xl border border-edge bg-surface p-5 shadow-sm transition-colors duration-300">
        <RankList title={text.ai.topAgents} empty={text.ai.none} items={ai.topAgents.map((a) => ({ label: a.name, value: a.runs }))} />
      </div>
    </div>
  )
}
