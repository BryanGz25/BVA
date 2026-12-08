import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { OptionGroup } from './option-group'
import { IdeaSummaryStep } from './idea-summary-step'
import { TextArea } from '../ui/text-area'
import { TextInput } from '../ui/text-input'
import { customIdea } from '../../content/es'
import type { CustomIdeaApi } from '../../hooks/useCustomIdea'

/** Contenido del paso actual del asistente de ideas. */
@Component({
  selector: 'bva-idea-step-body',
  imports: [OptionGroup, IdeaSummaryStep, TextArea, TextInput],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @let s = api().state();
    @let a = api().actions;
    @switch (api().stepId()) {
      @case ('tipo') {
        <bva-option-group [legend]="text.steps[0].title" [options]="text.kinds" [selected]="s.kinds" (picked)="a.toggle('kinds', $event)" [multiple]="true" layout="cards" />
      }
      @case ('problema') {
        <div class="flex flex-col gap-5">
          <bva-text-area id="idea-problem" name="problem" [label]="text.fields.problem" [value]="s.problem" (valueChange)="a.setText('problem', $event)" [error]="error() ?? undefined" [rows]="5" [required]="true" />
          <p class="-mt-3 text-[0.8rem] text-muted">{{ text.fields.problemPlaceholder }}</p>
          <bva-option-group [legend]="text.fields.today" [options]="text.today" [selected]="s.today" (picked)="a.toggle('today', $event)" [multiple]="true" />
        </div>
      }
      @case ('personas') {
        <div class="flex flex-col gap-6">
          <bva-option-group [legend]="text.fields.users" [options]="text.users" [selected]="s.users" (picked)="a.toggle('users', $event)" [multiple]="true" />
          <bva-option-group [legend]="text.fields.size" [options]="text.sizes" [selected]="one(s.size)" (picked)="a.pick('size', $event)" />
        </div>
      }
      @case ('plan') {
        <div class="flex flex-col gap-6">
          <bva-option-group [legend]="text.fields.timeline" [options]="text.timelines" [selected]="one(s.timeline)" (picked)="a.pick('timeline', $event)" />
          <bva-option-group [legend]="text.fields.budget" [options]="text.budgets" [selected]="one(s.budget)" (picked)="a.pick('budget', $event)" />
          <bva-text-input id="idea-business" name="business" [label]="text.fields.business" autocomplete="organization" [value]="s.business" (valueChange)="a.setText('business', $event)" />
        </div>
      }
      @default {
        <bva-idea-summary-step [api]="api()" />
      }
    }
  `,
})
export class IdeaStepBody {
  readonly api = input.required<CustomIdeaApi>()
  readonly error = input<string | null>(null)
  protected readonly text = customIdea
  protected one(id: string | null) {
    return id ? [id] : []
  }
}
