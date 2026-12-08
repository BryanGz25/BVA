import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { StatTiles } from '../admin/admin-card'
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
@Component({
  selector: 'bva-billing-standing',
  imports: [StatTiles],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-4' },
  template: `
    <div [attr.role]="tone() === 'ok' || tone() === 'neutral' ? 'status' : 'alert'" [class]="'flex items-start gap-3 rounded-md border p-4 ' + toneClass()">
      <span aria-hidden="true" [class]="'mt-1.5 size-2.5 shrink-0 rounded-full ' + dot()"></span>
      <p class="text-sm"><strong class="font-semibold">{{ standing().label }}.</strong> {{ standing().text }}</p>
    </div>
    <bva-stat-tiles [items]="tiles()" />
  `,
})
export class BillingStanding {
  readonly statement = input.required<Statement>()
  protected readonly tone = computed(() => standingTone(this.statement().standing))
  protected readonly toneClass = computed(() => TONE[this.tone()])
  protected readonly dot = computed(() => DOT[this.tone()])
  protected readonly standing = computed(() => text.standing[this.statement().standing])
  protected readonly tiles = computed(() => {
    const s = this.statement()
    return [
      { label: text.kpi.monthly, value: money(s.totals.monthly) },
      { label: text.kpi.next, value: s.nextCharge ? day(s.nextCharge) : '—' },
      { label: text.kpi.plan, value: money(s.totals.plan) },
      { label: `${text.kpi.agents} · ${text.kpi.agentsCount(activeAgents(s))}`, value: money(s.totals.agents) },
    ]
  })
}
