import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { ChoiceTile } from '../../ui/choice-tile'
import { ShortcutCallout } from '../../ui/shortcut-callout'
import { blankPreview, wizard } from '../../../content/es'
import { LAST_STEP, type Draft } from '../../../utils/blankPreview'
import type { StepActions } from './step-types'

/** Paso 1: tipo de negocio. Cada plantilla llena la página con textos, colores y productos de ejemplo. */
@Component({
  selector: 'bva-step-business',
  imports: [ChoiceTile, ShortcutCallout],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-4' },
  template: `
    <div role="group" [attr.aria-label]="title" class="grid grid-cols-2 gap-3 max-[420px]:grid-cols-1">
      @for (template of templates; track template.id) {
        <bva-choice-tile [selected]="draft().template === template.id" (picked)="actions().chooseTemplate(template.id)" className="flex flex-col gap-2 p-4 pr-8">
          <span aria-hidden="true" class="size-7 rounded-full border border-[rgba(0,0,0,0.08)]" [style.background]="template.color"></span>
          <span class="leading-snug font-semibold">{{ template.label }}</span>
          <span class="text-[0.8rem] leading-snug text-muted">{{ template.hint }}</span>
        </bva-choice-tile>
      }
    </div>
    <bva-shortcut-callout [hint]="text.shortcutBlankHint" [label]="text.shortcutBlank" (activated)="actions().goTo(last)" />
  `,
})
export class StepBusiness {
  readonly draft = input.required<Draft>()
  readonly actions = input.required<StepActions>()
  protected readonly title = blankPreview.steps[0].title
  protected readonly templates = blankPreview.templates
  protected readonly text = wizard
  protected readonly last = LAST_STEP
}
