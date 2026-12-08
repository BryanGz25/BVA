import { ChangeDetectionStrategy, Component, input } from '@angular/core'
import { StatusMessage } from '../ui/status-message'
import { useRequestConvert } from '../../hooks/useRequestConvert'
import { crm } from '../../content/es'
import { SMALL_BUTTON } from './crmClasses'

/** Botones para llevar una solicitud al CRM. */
@Component({
  selector: 'bva-crm-request-actions',
  imports: [StatusMessage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'flex flex-wrap items-center gap-2' },
  template: `
    <button type="button" [disabled]="c.sending()" (click)="c.convert('customer')" [class]="small">{{ text.toCustomer }}</button>
    <button type="button" [disabled]="c.sending()" (click)="c.convert('lead')" [class]="small">{{ text.toLead }}</button>
    <bva-status-message [tone]="c.state().tone">{{ c.state().message }}</bva-status-message>
  `,
})
export class CrmRequestActions {
  readonly id = input.required<string | number>()
  protected readonly text = crm.requests
  protected readonly small = SMALL_BUTTON
  protected readonly c = useRequestConvert(() => this.id())
}
