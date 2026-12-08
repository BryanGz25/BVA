import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { AdminCard } from '../admin/admin-card'
import { Button } from '../ui/button'
import { PanelAgentExtraRuns } from './panel-agent-extra-runs'
import type { AgentStoreState } from '../../hooks/useAgentStore'
import { agentStore as text } from '../../content/es'
import { date, money, subscriptionLabel, usagePercent } from '../../utils/agentStore'

@Component({
  selector: 'bva-panel-agent-store-account',
  imports: [AdminCard, Button, PanelAgentExtraRuns],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @if (a().data(); as data) {
      <bva-admin-card [title]="text.mine">
        @if (!data.subscriptions.length) {
          <p>{{ text.empty }}</p>
        }
        @if (data.trial.used; as used) {
          <p>{{ used.agentName }} · {{ text.trial }} · {{ text.ends(date(used.endsAt)) }}</p>
        }
        @for (l of unlisted(); track l.code) {
          <p>{{ l.name }}</p>
        }
        @for (s of data.subscriptions; track s.id) {
          <article class="grid gap-2 border-b border-edge py-3">
            <h3>{{ names(s) }} · {{ label(s) }}</h3>
            <p>{{ money(s.total) }} · {{ s.cancelAtPeriodEnd || s.status === 'cancelled' ? text.ends(date(s.currentPeriodEnd)) : text.next(date(s.currentPeriodEnd)) }}</p>
            @if (manage() && s.status !== 'cancelled') {
              <div class="flex flex-wrap gap-2">
                @if (s.cancelAtPeriodEnd) {
                  <bva-button [disabled]="a().busy()" (click)="a().action('subscriptions/' + s.id + '/resume')">{{ text.resume }}</bva-button>
                } @else if (a().confirm() === '' + s.id) {
                  <bva-button [disabled]="a().busy()" (click)="a().action('subscriptions/' + s.id + '/cancel')">{{ text.confirm }}</bva-button>
                  <bva-button (click)="a().setConfirm(null)">{{ text.back }}</bva-button>
                } @else {
                  <bva-button [disabled]="a().busy()" (click)="a().setConfirm('' + s.id)">{{ text.cancel }}</bva-button>
                }
              </div>
            }
          </article>
        }
      </bva-admin-card>
      <bva-admin-card [title]="text.usage">
        @if (!data.quotas.length) {
          <p>{{ text.empty }}</p>
        }
        @for (q of data.quotas; track $index) {
          <article class="grid gap-3 border-b border-edge py-4">
            <h3>{{ q.agentName }}</h3>
            <p>{{ text.used(q.usedRuns, q.includedRuns, q.extraRuns) }}</p>
            <progress [attr.aria-label]="q.agentName" class="h-3 w-full accent-blue" max="100" [value]="percent(q)"></progress>
            <p class="text-dim">{{ date(q.periodStart) }} · {{ date(q.periodEnd) }}</p>
            @if (manage() && q.source !== 'trial') {
              <bva-panel-agent-extra-runs [a]="a()" [code]="q.agentCode" />
            }
          </article>
        }
      </bva-admin-card>
      <bva-admin-card [title]="text.history">
        @if (!data.orders.length && !data.payments.length) {
          <p>{{ text.empty }}</p>
        }
        @for (o of data.orders; track o.id) {
          <div class="flex flex-wrap items-center gap-3 border-b border-edge py-3">
            <span>{{ text.order }} {{ o.id }} · {{ productName(o) }} · {{ date(o.createdAt) }} · {{ text.status[o.status] }} · {{ money(o.total) }}</span>
            @if (manage() && o.status === 'pending' && o.checkoutUrl) {
              <bva-button [to]="o.checkoutUrl">{{ text.continue }}</bva-button>
            }
          </div>
        }
        @for (p of data.payments; track p.id) {
          <p class="py-2">{{ text.payment }} {{ p.id }} · {{ text.order }} {{ p.orderId }} · {{ date(p.paidAt) }} · {{ text.status[p.status] }} · {{ money(p.total) }}</p>
        }
      </bva-admin-card>
    }
  `,
})
export class PanelAgentStoreAccount {
  readonly a = input.required<AgentStoreState>()
  readonly manage = input.required<boolean>()
  protected readonly text = text
  protected readonly money = money
  protected readonly date = date
  protected readonly label = subscriptionLabel
  protected readonly names = (s: { agents: { name: string }[] }) => s.agents.map((x) => x.name).join(', ')
  protected readonly percent = (q: { usedRuns: number; includedRuns: number; extraRuns: number }) => usagePercent(q.usedRuns, q.includedRuns, q.extraRuns)
  protected readonly unlisted = computed(() => {
    const data = this.a().data()
    if (!data) return []
    return data.licensed.filter(
      (l) => !data.subscriptions.some((s) => s.agents.some((agent) => agent.code === l.code)) && data.trial.used?.agentCode !== l.code,
    )
  })
  protected productName(o: { productCode: string; agents: { name: string }[] }) {
    return this.a().data()?.products.find((p) => p.code === o.productCode)?.name || o.agents.map((agent) => agent.name).join(', ') || text.agent
  }
}
