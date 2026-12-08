import { ChangeDetectionStrategy, Component, ElementRef, input, output, viewChild } from '@angular/core'
import { StatusMessage } from '../ui/status-message'
import { useCrmForm } from '../../hooks/useCrmForm'
import { useFocusOnMount } from '../../hooks/useFocusOnMount'
import { useUid } from '../../hooks/useUid'
import { crm } from '../../content/es'
import type { CrmField, CrmRow } from '../../utils/crm'
import { CrmFieldControl } from './crm-field-control'
import { PRIMARY_BUTTON, SMALL_BUTTON } from './crmClasses'

/** Formulario de alta o edición de un registro del panel. */
@Component({
  selector: 'bva-crm-form',
  imports: [StatusMessage, CrmFieldControl],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'contents' },
  template: `
    <form
      novalidate
      [attr.aria-labelledby]="uid + '-title'"
      (submit)="$event.preventDefault(); form.submit()"
      class="grid gap-4 rounded-md border border-fg bg-subtle p-4 sm:grid-cols-2"
    >
      <h3 #heading tabindex="-1" [id]="uid + '-title'" class="scroll-mt-28 font-display text-lg font-semibold wrap-break-word sm:col-span-2">{{ title() }}</h3>
      @for (field of fields(); track field.name) {
        <bva-crm-field-control [id]="uid + '-' + field.name" [field]="field" [values]="form.values()" (changed)="form.change($event[0], $event[1])" />
      }
      <div class="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button type="submit" [disabled]="form.sending()" [class]="primary">{{ form.sending() ? text.saving : text.save }}</button>
        <button type="button" (click)="cancelled.emit()" [class]="small">{{ text.cancel }}</button>
        <bva-status-message tone="error">{{ form.error() }}</bva-status-message>
      </div>
    </form>
  `,
})
export class CrmForm {
  readonly title = input.required<string>()
  readonly method = input.required<'POST' | 'PATCH'>()
  readonly path = input.required<string>()
  readonly fields = input.required<CrmField[]>()
  readonly row = input<CrmRow>()
  readonly extra = input<Record<string, unknown>>()
  readonly full = input(false)
  readonly done = output<void>()
  readonly cancelled = output<void>()
  private readonly heading = viewChild<ElementRef<HTMLHeadingElement>>('heading')
  protected readonly uid = useUid('crm-form')
  protected readonly text = crm
  protected readonly primary = PRIMARY_BUTTON
  protected readonly small = SMALL_BUTTON
  protected readonly form = useCrmForm({
    method: () => this.method(),
    path: () => this.path(),
    fields: () => this.fields(),
    row: () => this.row(),
    extra: () => this.extra(),
    full: () => this.full(),
    onDone: () => this.done.emit(),
  })
  constructor() {
    useFocusOnMount(() => this.heading()?.nativeElement)
  }
}
