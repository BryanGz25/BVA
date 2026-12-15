import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { StatTiles } from './admin-card'
import { RankList } from './rank-list'
import { ShareBar, type ShareItem } from '../ui/share-bar'
import { DonutChart } from '../ui/donut-chart'
import { count, share } from '../../utils/adminMetrics'
import type { AdminMetrics } from '../../services/adminInsightsService'
import { adminLive } from '../../content/es'

const { metrics: text, billing, industries } = adminLive
const PANEL = 'grid gap-6 rounded-xl border border-edge bg-surface p-5 shadow-sm transition-colors duration-300 md:grid-cols-2'

/** Suscripciones: activas, en prueba, vencidas, por rubro y por plan. */
@Component({
  selector: 'bva-metrics-subscriptions',
  imports: [StatTiles, ShareBar, DonutChart],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-4' },
  template: `
    <bva-stat-tiles [items]="tiles()" />
    <div [class]="panel">
      <bva-donut-chart [title]="text.byStatus" [unit]="text.subscriptions" [items]="statuses()" [empty]="text.none" />
      <bva-donut-chart [title]="text.byIndustry" [unit]="text.companies" [items]="sectors()" [empty]="text.none" />
    </div>
    <div class="rounded-xl border border-edge bg-surface p-5 shadow-sm transition-colors duration-300">
      <bva-share-bar [title]="text.byPlan" [items]="plans()" [empty]="text.none" />
    </div>
  `,
})
export class MetricsSubscriptions {
  readonly subscriptions = input.required<AdminMetrics['subscriptions']>()
  protected readonly text = text.business
  protected readonly panel = PANEL
  protected readonly tiles = computed(() => {
    const s = this.subscriptions()
    return [
      { label: text.business.active, value: count(s.byStatus.active ?? 0) },
      { label: text.business.trialing, value: count(s.byStatus.trialing ?? 0), hint: `${text.business.trialsEnding}: ${count(s.trialsEnding7)}` },
      { label: text.business.pastDue, value: count(s.byStatus.past_due ?? 0) },
      { label: text.business.conversion, value: `${s.trialConversion} %`, hint: `${text.business.newTenants}: ${count(s.newTenants30)}` },
    ]
  })
  protected readonly statuses = computed((): ShareItem[] => {
    const s = this.subscriptions()
    return [
      { id: 'active', label: text.business.active, value: s.byStatus.active ?? 0, tone: 'good' },
      { id: 'trialing', label: text.business.trialing, value: s.byStatus.trialing ?? 0, tone: 'none' },
      { id: 'past_due', label: text.business.pastDue, value: s.byStatus.past_due ?? 0, tone: 'bad' },
    ]
  })
  protected readonly plans = computed(() =>
    (Object.keys(billing.plans) as (keyof typeof billing.plans)[]).map((p) => ({ id: p, label: billing.plans[p], value: this.subscriptions().byPlan[p] ?? 0 })),
  )
  protected readonly sectors = computed(() =>
    (Object.keys(industries) as (keyof typeof industries)[]).map((i) => ({ id: i, label: industries[i], value: this.subscriptions().byIndustry[i] ?? 0 })),
  )
}

/** Uso de IA y personas activas. */
@Component({
  selector: 'bva-metrics-ai',
  imports: [StatTiles, RankList, DonutChart],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-4' },
  template: `
    <bva-stat-tiles [items]="tiles()" />
    <div [class]="panel">
      <bva-donut-chart [title]="text.byResult" [unit]="text.runsUnit" [empty]="text.none" [items]="results()" />
      <bva-rank-list [title]="text.topAgents" [empty]="text.none" [items]="agents()" />
    </div>
  `,
})
export class MetricsAi {
  readonly ai = input.required<AdminMetrics['ai']>()
  readonly people = input.required<AdminMetrics['people']>()
  protected readonly text = text.ai
  protected readonly panel = PANEL
  protected readonly tiles = computed(() => {
    const ai = this.ai()
    const people = this.people()
    return [
      { label: text.ai.using, value: count(ai.tenantsUsing30), hint: `${text.ai.licensed}: ${count(Math.max(ai.tenantsWithLicense, ai.tenantsWithSubscription))}` },
      { label: text.ai.runs, value: count(ai.runs30) },
      {
        label: text.ai.okRate,
        value: `${share(ai.byResult.ok ?? 0, ai.runs30)} %`,
        hint: ai.reliability
          ? `${text.ai.approval}: ${count(ai.reliability.approval)} · ${text.ai.verification}: ${count(ai.reliability.verification)} · ${text.ai.errors}: ${count(ai.reliability.error)}`
          : `${text.ai.review}: ${count(ai.byResult.revisar ?? 0)} · ${text.ai.errors}: ${count(ai.byResult.error ?? 0)}`,
      },
      { label: text.people.active, value: count(people.active), hint: `${text.people.recent}: ${count(people.activeLast7)}` },
    ]
  })
  protected readonly results = computed((): ShareItem[] => {
    const r = this.ai().byResult
    const split = this.ai().reliability
    if (split) {
      return [
        { id: 'ok', label: text.ai.okRate, value: split.ok, tone: 'good' },
        { id: 'approval', label: text.ai.approval, value: split.approval, tone: 'warn' },
        { id: 'verification', label: text.ai.verification, value: split.verification },
        { id: 'error', label: text.ai.errors, value: split.error, tone: 'bad' },
      ]
    }
    return [
      { id: 'ok', label: text.ai.okRate, value: r.ok ?? 0, tone: 'good' },
      { id: 'revisar', label: text.ai.review, value: r.revisar ?? 0, tone: 'warn' },
      { id: 'error', label: text.ai.errors, value: r.error ?? 0, tone: 'bad' },
    ]
  })
  protected readonly agents = computed(() => this.ai().topAgents.map((a) => ({ label: a.name, value: a.runs })))
}
