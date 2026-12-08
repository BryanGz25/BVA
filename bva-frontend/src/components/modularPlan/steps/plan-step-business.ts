import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { ChoiceTile } from '../../ui/choice-tile'
import { ShortcutCallout } from '../../ui/shortcut-callout'
import { modularPlan, wizard } from '../../../content/es'
import { PLAN_STEP_INDEX } from '../../../utils/modularPlan'
import type { ModularPlanApi } from '../../../hooks/useModularPlan'

/** Paso 1: tipo de negocio. Activa los módulos sugeridos para ese rubro. */
@Component({
  selector: 'bva-plan-step-business',
  imports: [ChoiceTile, ShortcutCallout],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-4' },
  template: `
    <div role="group" [attr.aria-label]="title" class="grid grid-cols-2 gap-3 max-[420px]:grid-cols-1">
      @for (business of businesses; track business.id) {
        <bva-choice-tile [selected]="api().state().business === business.id" (picked)="api().actions.chooseBusiness(business.id)" className="flex flex-col gap-1.5 p-4 pr-8">
          <span class="leading-snug font-semibold">{{ business.label }}</span>
          <span class="text-[0.8rem] leading-snug text-muted">{{ business.hint }}</span>
        </bva-choice-tile>
      }
    </div>
    @if (api().state().business) {
      <bva-shortcut-callout [hint]="text.shortcutModularHint" [label]="text.shortcutModular" (activated)="api().actions.goTo(steps.plan)" />
    }
  `,
})
export class PlanStepBusiness {
  readonly api = input.required<ModularPlanApi>()
  protected readonly title = modularPlan.steps[0].title
  protected readonly businesses = modularPlan.businesses
  protected readonly text = wizard
  protected readonly steps = PLAN_STEP_INDEX
}
