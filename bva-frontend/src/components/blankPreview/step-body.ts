import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { StepBusiness } from './steps/step-business'
import { StepBrand } from './steps/step-brand'
import { StepColors } from './steps/step-colors'
import { StepCover } from './steps/step-cover'
import { StepItems } from './steps/step-items'
import { StepContact } from './steps/step-contact'
import { StepSections } from './steps/step-sections'
import { StepPublish } from './steps/step-publish'
import type { BlankPreviewApi } from '../../hooks/useBlankPreview'
import type { LocalImage } from '../../hooks/useLocalImage'

export type PreviewImages = { logo: LocalImage; cover: LocalImage }

/** Contenido del paso actual del asistente. */
@Component({
  selector: 'bva-step-body',
  imports: [StepBusiness, StepBrand, StepColors, StepCover, StepItems, StepContact, StepSections, StepPublish],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    @let draft = api().draft();
    @let actions = api().actions;
    @switch (api().stepId()) {
      @case ('negocio') { <bva-step-business [draft]="draft" [actions]="actions" /> }
      @case ('marca') { <bva-step-brand [draft]="draft" [actions]="actions" [error]="error()" [logo]="images().logo" /> }
      @case ('colores') { <bva-step-colors [draft]="draft" [actions]="actions" /> }
      @case ('textos') { <bva-step-cover [draft]="draft" [actions]="actions" [error]="error()" [cover]="images().cover" /> }
      @case ('servicios') { <bva-step-items [draft]="draft" [actions]="actions" [error]="error()" /> }
      @case ('secciones') { <bva-step-sections [draft]="draft" [actions]="actions" /> }
      @case ('contacto') { <bva-step-contact [draft]="draft" [actions]="actions" [error]="error()" /> }
      @default {
        <bva-step-publish
          [draft]="draft"
          [actions]="actions"
          [publishState]="api().state().publish"
          [stage]="api().state().stage"
          [publish]="api().publish"
          [want]="api().wantThisPage"
        />
      }
    }
  `,
})
export class StepBody {
  readonly api = input.required<BlankPreviewApi>()
  readonly images = input.required<PreviewImages>()
  /** Error visible solo después de intentar avanzar. */
  readonly error = input<string | null>(null)
}
