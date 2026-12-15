import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { debtAging, type DebtTone } from '../../utils/agentViews'
import { money, type CrmRow } from '../../utils/crm'
import { agentSections } from '../../content/es'

const BAR: Record<DebtTone, string> = { soft: 'bg-blue', firm: 'bg-amber-500', formal: 'bg-red-500' }
const TAG: Record<DebtTone, string> = {
  soft: 'text-blue-strong dark:text-blue-soft',
  firm: 'text-amber-700 dark:text-amber-300',
  formal: 'text-error dark:text-red-300',
}

/** Cobros: cuánto le deben con atraso y, por cuenta, cuántos días y con qué tono escribirá el agente. */
@Component({
  selector: 'bva-agent-aging',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-3' },
  template: `
    @if (aging().items.length === 0) {
      <p class="m-0 text-sm text-dim">{{ text.empty }}</p>
    } @else {
      <p class="m-0 text-sm">
        <span class="text-dim">{{ text.total }}</span>
        <span class="ml-2 font-display text-2xl font-semibold tabular-nums">{{ money(aging().total) }}</span>
      </p>
      <ul class="m-0 grid list-none gap-2.5 p-0">
        @for (item of aging().items; track item.id) {
          <li class="grid gap-1 text-sm">
            <div class="flex flex-wrap items-baseline justify-between gap-x-3">
              <span class="min-w-0 font-semibold wrap-break-word">{{ item.customer }} <span class="font-normal text-dim">· {{ item.number }}</span></span>
              <span class="font-semibold tabular-nums">{{ money(item.balance) }}</span>
            </div>
            <span aria-hidden="true" class="h-1.5 overflow-hidden rounded-full bg-subtle">
              <span [class]="'block h-full rounded-full ' + bar[item.tone]" [style.width.%]="item.share * 100"></span>
            </span>
            <span class="flex flex-wrap gap-x-1.5 text-xs"><span class="text-dim">{{ text.days(item.days) }}</span><span aria-hidden="true" class="text-dim">·</span><span [class]="'font-semibold ' + tag[item.tone]">{{ text.tones[item.tone] }}</span></span>
          </li>
        }
      </ul>
    }
  `,
})
export class AgentAging {
  readonly rows = input.required<readonly CrmRow[]>()
  protected readonly text = agentSections.views.aging
  protected readonly aging = computed(() => debtAging(this.rows()))
  protected readonly money = money
  protected readonly bar = BAR
  protected readonly tag = TAG
}
