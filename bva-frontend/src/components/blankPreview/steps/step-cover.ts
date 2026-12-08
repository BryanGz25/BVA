import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core'
import { TextInput } from '../../ui/text-input'
import { TextArea } from '../../ui/text-area'
import { ChoiceTile } from '../../ui/choice-tile'
import { ImagePicker } from '../../ui/image-picker'
import { blankPreview } from '../../../content/es'
import { coverImage, type Draft } from '../../../utils/blankPreview'
import type { LocalImage } from '../../../hooks/useLocalImage'
import type { StepActions } from './step-types'

const { fields, covers } = blankPreview

/** Paso 4: portada. Frase, descripción, botón y foto: una de ejemplo o la suya propia. */
@Component({
  selector: 'bva-step-cover',
  imports: [TextInput, TextArea, ChoiceTile, ImagePicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-5' },
  template: `
    <bva-text-input id="pv-headline" name="headline" [label]="fields.headline" [value]="draft().headline" (valueChange)="actions().setField('headline', $event)" [error]="error() ?? undefined" [required]="true" />
    <bva-text-area id="pv-lead" name="lead" [label]="fields.lead" [rows]="3" [value]="draft().lead" (valueChange)="actions().setField('lead', $event)" />
    <bva-text-input id="pv-cta" name="ctaLabel" [label]="fields.ctaLabel" [value]="draft().ctaLabel" (valueChange)="actions().setField('ctaLabel', $event)" />
    <bva-image-picker [image]="cover()" [label]="fields.cover" [uploadLabel]="fields.coverUpload" [replaceLabel]="fields.coverUpload" [removeLabel]="fields.coverRemove" />
    <div role="group" [attr.aria-label]="fields.cover" class="grid grid-cols-3 gap-2.5 max-[420px]:grid-cols-2">
      @for (option of options(); track option.id) {
        @let src = source(option.id);
        <bva-choice-tile [label]="option.label" [selected]="draft().cover === option.id" (picked)="actions().setField('cover', option.id)" className="overflow-hidden p-0">
          @if (src) {
            <img [src]="src" alt="" loading="lazy" class="block aspect-4/3 w-full object-cover" />
          } @else {
            <span aria-hidden="true" class="block aspect-4/3 w-full bg-[linear-gradient(135deg,var(--pv-accent),#0a0a0b)]"></span>
          }
          <span aria-hidden="true" class="block px-2 py-1.5 text-[0.7rem] leading-tight font-semibold text-muted">{{ option.label }}</span>
        </bva-choice-tile>
      }
    </div>
  `,
})
export class StepCover {
  readonly draft = input.required<Draft>()
  readonly actions = input.required<StepActions>()
  readonly error = input<string | null>(null)
  readonly cover = input.required<LocalImage>()
  protected readonly fields = fields
  protected readonly options = computed(() => (this.cover().url() ? [{ id: 'propia', label: fields.coverOwn }, ...covers] : covers))
  protected source(id: string) {
    return id === 'propia' ? this.cover().url() : coverImage(id, this.draft().template)
  }
}
