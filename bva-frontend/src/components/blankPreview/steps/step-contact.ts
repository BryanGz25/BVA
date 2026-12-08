import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { TextInput } from '../../ui/text-input'
import { blankPreview } from '../../../content/es'
import type { Draft } from '../../../utils/blankPreview'
import type { StepActions } from './step-types'

/** Paso 6: WhatsApp, horario y dirección que aparecen en la sección de contacto. */
@Component({
  selector: 'bva-step-contact',
  imports: [TextInput],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-col gap-5' },
  template: `
    <bva-text-input id="pv-whatsapp" name="whatsapp" type="tel" inputmode="numeric" placeholder="8888 8888" [label]="fields.whatsapp" [value]="draft().whatsapp" (valueChange)="actions().setField('whatsapp', $event)" [error]="error() ?? undefined" />
    <bva-text-input id="pv-hours" name="hours" [label]="fields.hours" [value]="draft().hours" (valueChange)="actions().setField('hours', $event)" />
    <bva-text-input id="pv-address" name="address" [label]="fields.address" [value]="draft().address" (valueChange)="actions().setField('address', $event)" />
  `,
})
export class StepContact {
  readonly draft = input.required<Draft>()
  readonly actions = input.required<StepActions>()
  readonly error = input<string | null>(null)
  protected readonly fields = blankPreview.fields
}
