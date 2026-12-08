import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { AddOnHint } from '../add-on-hint'
import { ModuleSwitch } from '../module-switch'
import { modularPlan } from '../../../content/es'
import { suggestedFor } from '../../../utils/modularPlan'
import { useModuleFilter } from '../../../hooks/useModuleFilter'
import type { ModularPlanApi } from '../../../hooks/useModularPlan'

/**
 * Paso 3: módulos con su interruptor y precio. Las pestañas filtran por sugeridos, activos o
 * grupo para encontrar rápido lo que busca.
 */
@Component({
  selector: 'bva-plan-step-modules',
  imports: [AddOnHint, ModuleSwitch],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-4' },
  template: `
    <bva-add-on-hint [hint]="api().addOn()" (activate)="api().actions.toggle($event)" />
    <div role="tablist" [attr.aria-label]="guide.filtersLabel" class="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
      @for (tab of f.tabs(); track tab.id) {
        @let on = f.filter() === tab.id;
        <button
          type="button"
          role="tab"
          [attr.aria-selected]="on"
          (click)="f.setFilter(tab.id)"
          [class]="'flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[0.8rem] font-semibold whitespace-nowrap transition-colors duration-160 ' + (on ? 'border-ink bg-ink text-white' : 'border-line bg-white text-muted hover:text-ink')"
        >
          {{ tab.label }}
          <span [class]="'rounded-full px-1.5 text-[0.7rem] ' + (on ? 'bg-[rgba(255,255,255,0.18)]' : 'bg-mist')">{{ tab.count }}</span>
        </button>
      }
    </div>
    @for (k of [f.filter()]; track k) {
      <div role="tabpanel" class="flex animate-[fade-in_250ms_ease-out_both] flex-col gap-2.5">
        @for (module of f.modules(); track module.id) {
          <bva-module-switch [module]="module" [on]="api().state().active.includes(module.id)" [suggested]="suggested().includes(module.id)" (toggled)="api().actions.toggle($event)" />
        }
        @if (f.modules().length === 0) {
          <p class="rounded-md bg-mist p-4 text-center text-[0.875rem] text-muted">{{ guide.noneInFilter }}</p>
        }
      </div>
    }
  `,
})
export class PlanStepModules {
  readonly api = input.required<ModularPlanApi>()
  protected readonly guide = modularPlan.guide
  protected readonly suggested = computed(() => suggestedFor(this.api().state().business))
  protected readonly f = useModuleFilter(() => this.api().state().active, () => this.suggested())
}
