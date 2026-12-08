import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { ChoiceTile } from '../../ui/choice-tile'
import { modularPlan, pricing } from '../../../content/es'
import { packModules } from '../../../utils/modularPlan'
import { formatColones, modularQuote } from '../../../utils/pricing'
import type { ModularPlanApi } from '../../../hooks/useModularPlan'

/** Paso 2: plantillas de plan. Cada una muestra cuántos módulos trae y cuánto cuesta al mes. */
@Component({
  selector: 'bva-plan-step-pack',
  imports: [ChoiceTile],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'group', '[attr.aria-label]': 'title', class: 'grid grid-cols-2 gap-3 max-[420px]:grid-cols-1' },
  template: `
    @for (item of items(); track item.pack.id) {
      <bva-choice-tile [selected]="api().state().pack === item.pack.id" (picked)="api().actions.choosePack(item.pack.id)" className="flex flex-col gap-1.5 p-4 pr-8">
        @if (item.pack.popular) {
          <span class="w-fit rounded-full bg-blue px-2 py-0.5 text-[0.6rem] font-bold tracking-[0.06em] text-white uppercase">{{ meta.popular }}</span>
        }
        <span class="font-semibold">{{ item.pack.name }}</span>
        <span class="text-[0.8rem] leading-snug text-muted">{{ item.pack.summary }}</span>
        <span class="mt-1 text-[0.8rem] text-muted">{{ meta.modules(item.count) }}</span>
        @for (k of [item.price + '-' + api().state().billing]; track k) {
          <span class="animate-[fade-in_300ms_ease-out_both] text-[1.05rem] font-bold text-ink">{{ item.price }}<span class="text-[0.75rem] font-normal text-muted"> {{ perMonth }}</span></span>
        }
      </bva-choice-tile>
    }
  `,
})
export class PlanStepPack {
  readonly api = input.required<ModularPlanApi>()
  protected readonly title = modularPlan.steps[1].title
  protected readonly meta = modularPlan.packMeta
  protected readonly perMonth = pricing.perMonth
  protected readonly items = computed(() => {
    const s = this.api().state()
    return modularPlan.packs.map((pack) => {
      const modules = packModules(pack.id, s.business, s.active)
      return { pack, count: modules.length, price: formatColones(modularQuote(modules, s.billing).perMonth) }
    })
  })
}
