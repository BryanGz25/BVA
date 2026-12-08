import { ChangeDetectionStrategy, Component, input, output } from '@angular/core'
import { Button } from '../ui/button'
import { agents } from '../../content/es'
import { formatColones } from '../../utils/pricing'
import { packSavings, packSum } from '../../utils/agents'
import type { AgentPack } from '../../config/agents'

type ItemId = keyof typeof agents.items
type PackId = keyof typeof agents.packs

/** Paquetes de agentes por sector, con lo que costarían por separado y el ahorro. */
@Component({
  selector: 'bva-agent-packs',
  imports: [Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <ul class="m-0 grid list-none grid-cols-3 gap-grid p-0 max-[1100px]:grid-cols-2 max-sm:grid-cols-1">
      @for (pack of packs(); track pack.id) {
        @let all = pack.id === 'todo';
        @let name = text.packs[asPack(pack.id)];
        <li [class]="'flex flex-col gap-3 rounded-lg border p-6 ' + (all ? 'border-ink bg-ink text-white' : 'border-line bg-white')">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-[1.2rem]">{{ name }}</h3>
            <span class="rounded-full bg-success px-2.5 py-0.5 text-[0.72rem] font-bold text-white">{{ text.packSave(savings(pack)) }}</span>
          </div>
          <p class="font-display text-[1.6rem] leading-none font-extrabold">
            {{ money(pack.price) }} <span [class]="'text-[0.85rem] font-normal ' + (all ? 'text-muted-on-dark' : 'text-muted')">{{ text.perMonth }}</span>
          </p>
          <p [class]="'text-[0.8rem] line-through ' + (all ? 'text-muted-on-dark' : 'text-muted')">{{ text.packSeparate(money(sum(pack))) }}</p>
          <div class="flex flex-col gap-1.5">
            <span [class]="'text-[0.72rem] font-semibold tracking-[0.12em] uppercase ' + (all ? 'text-muted-on-dark' : 'text-muted')">{{ text.packIncludes }}</span>
            <ul class="m-0 flex list-none flex-wrap gap-1.5 p-0">
              @for (id of pack.agents; track id) {
                <li [class]="'rounded-full px-2.5 py-1 text-[0.75rem] font-semibold ' + (all ? 'bg-white/10' : 'bg-mist')">{{ agentName(id) }}</li>
              }
            </ul>
          </div>
          <bva-button (click)="want.emit(name)" [variant]="all ? 'primary' : 'secondary'" [onDark]="all" className="mt-auto w-full">{{ text.wantPack }}</bva-button>
        </li>
      }
    </ul>
  `,
})
export class AgentPacks {
  readonly packs = input.required<readonly AgentPack[]>()
  readonly want = output<string>()
  protected readonly text = agents
  protected asPack(id: string) {
    return id as PackId
  }
  protected savings(pack: AgentPack) {
    return packSavings(pack)
  }
  protected sum(pack: AgentPack) {
    return packSum(pack)
  }
  protected money(value: number) {
    return formatColones(value)
  }
  protected agentName(id: string) {
    return agents.items[id as ItemId]?.name ?? id
  }
}
