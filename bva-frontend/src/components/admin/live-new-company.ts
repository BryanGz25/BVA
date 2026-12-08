import { ChangeDetectionStrategy, Component, output } from '@angular/core'
import { AdminCard } from './admin-card'
import { BTN_LINE, BTN_MAIN, Feedback, InputField, SelectField } from './live-ui'
import { useAdminNewTenant } from '../../hooks/useAdminNewTenant'
import type { ApiTenant } from '../../services/adminTenantService'
import { adminLive } from '../../content/es'

/** Alta real de una empresa, con su dueño opcional. */
@Component({
  selector: 'bva-live-new-company',
  imports: [AdminCard, Feedback, InputField, SelectField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
  template: `
    <bva-admin-card [title]="text.title" [lead]="text.lead">
      <form novalidate (submit)="f.submit($event)" class="grid gap-4">
        <div class="grid gap-4 sm:grid-cols-2">
          <bva-input-field [label]="text.name" [value]="f.values().name" [error]="f.errors().name" (changed)="f.set('name', $event)" />
          <bva-input-field [label]="text.slug" [value]="f.values().slug" [error]="f.errors().slug" (changed)="f.set('slug', $event)" />
          <bva-select-field [label]="text.industry" [value]="f.values().industry" (changed)="f.set('industry', $event)">
            @for (o of industries; track o[0]) {
              <option [value]="o[0]">{{ o[1] }}</option>
            }
          </bva-select-field>
          <bva-input-field [label]="text.color" [value]="f.values().color" [error]="f.errors().color" (changed)="f.set('color', $event)" />
        </div>
        <fieldset class="grid gap-3 sm:grid-cols-3">
          <legend class="mb-2 text-sm font-semibold">{{ text.ownerTitle }}</legend>
          <bva-input-field [label]="text.ownerName" [value]="f.values().ownerName" (changed)="f.set('ownerName', $event)" />
          <bva-input-field [label]="text.ownerEmail" type="email" [value]="f.values().ownerEmail" (changed)="f.set('ownerEmail', $event)" />
          <bva-input-field [label]="text.ownerPassword" type="password" [value]="f.values().ownerPassword" (changed)="f.set('ownerPassword', $event)" />
        </fieldset>
        @if (f.errors().owner) {
          <p role="alert" class="text-sm text-error">{{ f.errors().owner }}</p>
        }
        <bva-feedback [state]="f.state()" />
        <div class="flex justify-end gap-2">
          <button type="button" (click)="closed.emit()" [class]="line">{{ text.cancel }}</button>
          <button type="submit" [disabled]="f.busy()" [class]="main">{{ f.busy() ? text.creating : text.create }}</button>
        </div>
      </form>
    </bva-admin-card>
  `,
})
export class LiveNewCompany {
  readonly created = output<ApiTenant>()
  readonly closed = output<void>()
  protected readonly text = adminLive.form
  protected readonly industries = Object.entries(adminLive.industries)
  protected readonly line = BTN_LINE
  protected readonly main = BTN_MAIN
  protected readonly f = useAdminNewTenant((tenant) => this.created.emit(tenant))
}
