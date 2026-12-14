import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { BTN_LINE, BTN_MAIN, formatMoment } from '../admin/live-ui'
import type { AgentResultsState } from '../../hooks/useAgentResults'
import { metricValue, splitMetrics } from '../../utils/agentResults'
import { agentSections } from '../../content/es'

/**
 * Resultado del mes de un agente en cifras grandes (₡ recuperados, citas confirmadas…) y la lista
 * «Pendiente de usted»: el siguiente recordatorio de cobro o la cita que no ha confirmado.
 */
@Component({
  selector: 'bva-agent-results-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-5' },
  template: `
    <div class="grid gap-3 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,2fr)]">
      <div class="grid content-center gap-1 rounded-md border border-edge bg-[rgba(47,91,255,0.06)] p-4">
        <p class="m-0 text-xs font-semibold text-dim">{{ label(split().main[0]?.key) }}</p>
        @for (m of split().main; track m.currency ?? m.key) {
          <p class="m-0 font-display text-3xl font-semibold leading-tight">{{ value(m) }}</p>
        }
        @if (hint(split().main[0]?.key); as h) {
          <p class="m-0 text-xs text-dim">{{ h }}</p>
        }
      </div>
      <dl class="m-0 grid grid-cols-2 gap-3 sm:grid-cols-3">
        @for (m of split().rest; track m.key) {
          <div class="rounded-md border border-edge p-3">
            <dt class="text-xs text-dim">{{ label(m.key) }}</dt>
            <dd class="m-0 text-xl font-semibold">{{ value(m) }}</dd>
          </div>
        }
      </dl>
    </div>

    @if (info().length) {
      <div class="grid gap-2">
        <p class="m-0 text-sm font-semibold">{{ info()[0]!.kind === 'restock' ? text.restockTitle : text.payrollTitle }}</p>
        <ul class="m-0 grid list-none gap-2 p-0">
          @for (p of info(); track p.id) {
            <li class="rounded-md border border-edge p-3 text-sm">
              <span class="font-semibold">{{ p.customerName }}</span>
              <span class="block text-dim">
                {{ p.kind === 'restock' ? text.restockDetail(p.daysLeft ?? 0, p.attempts) : text.payrollDetail(p.amount === null || p.amount === undefined ? null : crc(p.amount), p.days ?? 0) }}
              </span>
            </li>
          }
        </ul>
        @if (info()[0]!.kind === 'payroll') {
          <p class="m-0 text-xs text-dim">{{ text.payrollNote }}</p>
        }
      </div>
    }

    @if (canAct() && hasFollowUps()) {
      <div class="grid gap-2">
        <p class="m-0 text-sm font-semibold">{{ text.pendingTitle }}</p>
        @if (actionable().length === 0) {
          <p class="m-0 text-sm text-dim">{{ text.pendingEmpty }}</p>
        }
        <ul class="m-0 grid list-none gap-2 p-0">
          @for (p of actionable(); track p.id) {
            <li class="flex flex-wrap items-center justify-between gap-3 rounded-md border border-edge p-3 text-sm">
              <span class="min-w-0 flex-1 basis-60">
                <span class="font-semibold">{{ p.customerName }}</span>
                <span class="block text-dim">{{ p.kind === 'remind' ? text.remindDetail(p.attempts) : text.confirmDetail(moment(p.at!)) }}</span>
              </span>
              <span class="flex flex-wrap gap-2">
                @if (p.kind === 'remind') {
                  <button type="button" [class]="main" [disabled]="r().busy() !== null" (click)="r().remind(p.id)">{{ text.remind(p.attempts + 1) }}</button>
                } @else {
                  @if (p.phone) {
                    <a [class]="line" [href]="'tel:' + p.phone">{{ text.call }}</a>
                  }
                  <button type="button" [class]="main" [disabled]="r().busy() !== null" (click)="r().settle(p.id, 'yes')">{{ text.confirmed }}</button>
                  <button type="button" [class]="line" [disabled]="r().busy() !== null" (click)="r().settle(p.id, 'no')">{{ text.cancelled }}</button>
                }
              </span>
            </li>
          }
        </ul>
        @if (r().blockedLink(); as link) {
          <a [class]="line + ' justify-self-start'" [href]="link" target="_blank" rel="noopener noreferrer">{{ text.openWhatsapp }} ↗</a>
        }
        @if (r().error()) {
          <p role="alert" class="m-0 text-sm text-error">{{ r().error() }}</p>
        }
      </div>
    }
  `,
})
export class AgentResultsCard {
  readonly r = input.required<AgentResultsState>()
  /** El visor ve las cifras pero no actúa. */
  readonly canAct = input(false)
  protected readonly text = agentSections.results
  protected readonly line = BTN_LINE
  protected readonly main = BTN_MAIN
  protected readonly moment = formatMoment
  protected readonly value = metricValue
  protected readonly split = computed(() => splitMetrics(this.r().metrics()))
  /** Cobros y citas: algo que hacer. Inventario y RR. HH.: una lista para leer. */
  protected readonly actionable = computed(() => this.r().pending().filter((p) => p.kind === 'remind' || p.kind === 'confirm'))
  protected readonly info = computed(() => this.r().pending().filter((p) => p.kind === 'restock' || p.kind === 'payroll'))
  readonly hasFollowUps = input(false)
  protected readonly crc = (n: number) => metricValue({ key: 'amount', value: n, currency: 'CRC' })
  protected readonly label = (key: string | undefined) => (key ? (this.text.metrics[key] ?? key) : '')
  protected readonly hint = (key: string | undefined) => (key ? (this.text.hints[key] ?? '') : '')
}
