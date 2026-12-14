import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { agentDemo, agents } from '../../content/es'
import { formatColones } from '../../utils/pricing'
import type { AgentOffer } from '../../config/agents'
import { isTryable } from '../../config/agentDemos'

const NUMBER = new Intl.NumberFormat('es-CR')
type ItemId = keyof typeof agents.items

/** Tarjeta de un agente: qué hace, en qué sectores sirve, su licencia y qué incluye. */
@Component({
  selector: 'bva-agent-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <li class="flex flex-col gap-3 rounded-lg border border-line bg-white p-5 transition-[transform,box-shadow] duration-220 ease-brand hover:-translate-y-0.5 hover:shadow-[0_20px_50px_-30px_rgba(10,10,11,0.35)]">
      <div class="flex items-start gap-3">
        <span aria-hidden="true" class="grid size-10 shrink-0 place-items-center rounded-md bg-[linear-gradient(135deg,var(--color-blue),#7c3aed)] text-[0.9rem] font-bold text-white">IA</span>
        <div class="flex min-w-0 flex-col gap-1">
          <h3 class="text-[1.05rem] leading-tight">{{ item().name }}</h3>
          @if (ready()) {
            <span class="inline-flex items-center gap-1.5 self-start rounded-full bg-success/10 px-2 py-0.5 text-[0.7rem] font-bold text-success"><span aria-hidden="true" class="size-1.5 rounded-full bg-success"></span>{{ readyText }}</span>
          }
          <ul class="m-0 flex list-none flex-wrap gap-1.5 p-0">
            @for (s of agent().sectors; track s) {
              <li class="rounded-full bg-mist px-2 py-0.5 text-[0.7rem] font-semibold text-muted">{{ text.sectors[s] }}</li>
            }
          </ul>
        </div>
      </div>
      <p class="text-[0.9rem] leading-snug text-muted">{{ item().text }}</p>
      <div class="mt-auto flex flex-wrap items-end justify-between gap-3 border-t border-line pt-3">
        <div class="flex flex-col">
          <span class="font-display text-[1.2rem] font-bold">{{ price() }} <span class="text-[0.8rem] font-normal text-muted">{{ text.perMonth }}</span></span>
          <span class="text-[0.75rem] text-muted">{{ runs() }}</span>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" (click)="preview.emit(agent().id)" class="min-h-10 cursor-pointer rounded-md px-3 text-[0.85rem] font-semibold text-blue-strong hover:bg-blue/8">{{ previewText }}</button>
          <button type="button" (click)="want.emit(item().name)" class="min-h-10 cursor-pointer rounded-md border border-ink px-3 text-[0.85rem] font-semibold hover:bg-ink hover:text-white">{{ text.want }}</button>
        </div>
      </div>
    </li>
  `,
})
export class AgentCard {
  readonly agent = input.required<AgentOffer>()
  readonly want = output<string>()
  /** «Ver cómo funciona»: lleva a la vista previa con este agente. */
  readonly preview = output<string>()
  protected readonly previewText = agentDemo.preview
  protected readonly readyText = agentDemo.ready
  protected readonly ready = computed(() => isTryable(this.agent().id))
  protected readonly text = agents
  protected readonly item = computed(() => agents.items[this.agent().id as ItemId])
  protected readonly price = computed(() => formatColones(this.agent().monthly))
  protected readonly runs = computed(() => agents.runs(NUMBER.format(this.agent().runs)))
}
