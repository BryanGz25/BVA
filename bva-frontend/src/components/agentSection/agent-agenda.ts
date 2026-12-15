import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { agendaSummary, agendaWeek, type AgendaItem } from '../../utils/agentViews'
import { valueLabel, type CrmRow } from '../../utils/crm'
import { agentSections, crm } from '../../content/es'

/** Color del borde de cada cita según lo que le falta: aprobar, teléfono, confirmar o nada. */
const tone = (item: AgendaItem) =>
  item.awaiting || item.noPhone ? 'border-l-amber-500 bg-amber-500/8' : item.status === 'confirmed' ? 'border-l-emerald-500 bg-emerald-500/8' : 'border-l-blue bg-blue/8'

/**
 * Agenda de la semana del agente de citas: siete días con sus citas, y en ámbar las que necesitan
 * algo de usted (aprobarla o conseguir el teléfono para confirmarla).
 */
@Component({
  selector: 'bva-agent-agenda',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'grid gap-3' },
  template: `
    <p class="m-0 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <span class="font-semibold">{{ text.summary(summary().total) }}</span>
      @if (summary().awaiting) {
        <span class="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">{{ text.awaiting(summary().awaiting) }}</span>
      }
      @if (summary().noPhone) {
        <span class="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">{{ text.noPhone(summary().noPhone) }}</span>
      }
    </p>
    <ol class="m-0 grid list-none gap-2 p-0 lg:grid-cols-7">
      @for (day of days(); track day.key) {
        <li [class]="'flex min-w-0 flex-col gap-1.5 rounded-md border p-2 max-lg:flex-row max-lg:items-start max-lg:gap-3 ' + (day.today ? 'border-blue/60 bg-blue/5' : 'border-edge')">
          <p class="m-0 flex shrink-0 items-baseline gap-1 text-xs max-lg:w-16 max-lg:flex-col max-lg:gap-0 lg:justify-between">
            <span class="font-semibold capitalize">{{ day.today ? text.today : day.weekday }}</span>
            <span class="text-dim">{{ day.day }}</span>
          </p>
          @if (day.items.length === 0) {
            <p class="m-0 text-xs text-dim">{{ text.free }}</p>
          } @else {
            <ul class="m-0 grid min-w-0 flex-1 list-none gap-1.5 p-0">
              @for (item of day.items; track item.id) {
                <li [class]="'min-w-0 rounded border-l-3 px-2 py-1.5 text-xs leading-snug ' + toneOf(item)" [attr.title]="statusOf(item)">
                  <span class="block font-semibold tabular-nums">{{ item.time }}</span>
                  <span class="block wrap-break-word">{{ item.customer }}</span>
                  @if (item.service) {
                    <span class="block text-dim wrap-break-word">{{ item.service }}</span>
                  }
                  @if (item.awaiting) {
                    <span class="mt-0.5 block font-semibold text-amber-700 dark:text-amber-300">{{ text.awaitingTag }}</span>
                  } @else if (item.noPhone) {
                    <span class="mt-0.5 block font-semibold text-amber-700 dark:text-amber-300">{{ text.noPhoneTag }}</span>
                  }
                </li>
              }
            </ul>
          }
        </li>
      }
    </ol>
  `,
})
export class AgentAgenda {
  readonly rows = input.required<readonly CrmRow[]>()
  protected readonly text = agentSections.views.agenda
  protected readonly days = computed(() => agendaWeek(this.rows()))
  protected readonly summary = computed(() => agendaSummary(this.days()))
  protected readonly toneOf = tone
  protected statusOf(item: AgendaItem) {
    return valueLabel(item.status, crm.feminineValues)
  }
}
