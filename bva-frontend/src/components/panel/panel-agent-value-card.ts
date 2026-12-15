import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import type { AgentValue } from '../../services/agentValueService'
import { approximateNotes, comparison, hoursLabel, phrases, setupLines } from '../../utils/agentValue'
import { money } from '../../utils/agentStore'
import { agentValue } from '../../content/es'

/**
 * Lo que logró un agente en el mes, la comparación con el mes anterior y el precio de su licencia al
 * lado (sin calcular un retorno). Sin actividad no muestra ceros: dice qué falta para que trabaje.
 */
@Component({
  selector: 'bva-panel-agent-value-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block h-full' },
  template: `
    <article class="flex h-full flex-col gap-2 rounded-md border border-edge p-4">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <h3 class="m-0 min-w-0 font-semibold wrap-break-word">{{ agent().name }}</h3>
        @if (hours(); as h) {
          <span class="shrink-0 rounded-full bg-subtle px-2.5 py-0.5 text-xs font-semibold">{{ text.hours(h) }} · {{ text.estimated }}</span>
        }
      </div>
      @if (!agent().licensed) {
        <p class="m-0 text-xs text-dim">{{ text.notLicensed }}</p>
      }
      @if (agent().active) {
        @if (lines().length) {
          <ul class="m-0 grid list-none gap-1 p-0 text-sm">
            @for (line of lines(); track line) {
              <li>{{ line }}</li>
            }
          </ul>
        } @else {
          <p class="m-0 text-sm">{{ text.runs(agent().runs.total, agent().runs.ok) }}</p>
        }
        @if (compare(); as c) {
          <p class="m-0 text-xs text-dim">{{ c }}</p>
        }
        @for (why of notes(); track why) {
          <p class="m-0 text-xs text-dim">* {{ why }}</p>
        }
      } @else {
        <div role="note" class="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
          @if (setup().length) {
            <p class="m-0 font-semibold">{{ text.setupTitle }}</p>
            <ul class="m-0 mt-1 grid gap-1 pl-5">
              @for (line of setup(); track line) {
                <li>{{ line }}</li>
              }
            </ul>
          } @else {
            <p class="m-0">{{ text.setupIdle }}</p>
          }
        </div>
      }
      <p class="m-0 mt-auto border-t border-edge pt-2 text-xs text-dim">{{ price() }}</p>
    </article>
  `,
})
export class PanelAgentValueCard {
  readonly agent = input.required<AgentValue>()
  protected readonly text = agentValue
  protected readonly lines = computed(() => phrases(this.agent().code, this.agent().metrics))
  protected readonly hours = computed(() => hoursLabel(this.agent().minutesSaved))
  protected readonly compare = computed(() => comparison(this.agent().code, this.agent().metrics, this.agent().previous.metrics))
  protected readonly setup = computed(() => setupLines(this.agent().setup))
  protected readonly notes = computed(() => approximateNotes(this.agent().metrics))
  protected readonly price = computed(() => {
    const p = this.agent().price
    return p ? this.text.price(money(p.total)) : this.text.priceNone
  })
}
