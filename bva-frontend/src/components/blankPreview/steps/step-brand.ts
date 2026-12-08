import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { TextInput } from '../../ui/text-input'
import { ChoiceTile } from '../../ui/choice-tile'
import { ImagePicker } from '../../ui/image-picker'
import { PreviewLogo } from '../../ui/preview-logo'
import { blankPreview } from '../../../content/es'
import type { Draft, LogoShape } from '../../../utils/blankPreview'
import type { LocalImage } from '../../../hooks/useLocalImage'
import type { StepActions } from './step-types'

/** Paso 2: nombre y logo. Sin logo se usan las iniciales con el color de la marca. */
@Component({
  selector: 'bva-step-brand',
  imports: [TextInput, ChoiceTile, ImagePicker, PreviewLogo],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-6' },
  template: `
    <bva-text-input
      id="pv-name"
      name="name"
      [label]="fields.name"
      [value]="draft().name"
      (valueChange)="actions().setField('name', $event)"
      [error]="error() ?? undefined"
      autocomplete="organization"
      [required]="true"
    />
    <bva-image-picker [image]="logo()" [label]="fields.logo" [uploadLabel]="fields.logoButton" [replaceLabel]="fields.logoReplace" [removeLabel]="fields.logoRemove">
      <bva-preview-logo [name]="draft().name" [url]="logo().url()" [shape]="draft().logoShape" [size]="56" />
    </bva-image-picker>
    <div role="group" [attr.aria-label]="fields.shape" class="flex flex-col gap-3">
      <span aria-hidden="true" class="text-[0.9rem] font-semibold">{{ fields.shape }}</span>
      <div class="flex gap-3">
        @for (shape of shapes; track shape) {
          <bva-choice-tile [selected]="draft().logoShape === shape" (picked)="actions().setShape(shape)" className="flex items-center gap-3 px-4 py-3 pr-9">
            <bva-preview-logo [name]="draft().name" [url]="logo().url()" [shape]="shape" [size]="32" />
            <span class="text-[0.9rem] font-semibold">{{ fields.shapes[shape] }}</span>
          </bva-choice-tile>
        }
      </div>
    </div>
  `,
})
export class StepBrand {
  readonly draft = input.required<Draft>()
  readonly actions = input.required<StepActions>()
  readonly error = input<string | null>(null)
  readonly logo = input.required<LocalImage>()
  protected readonly fields = blankPreview.fields
  protected readonly shapes: LogoShape[] = ['circle', 'square']
}
